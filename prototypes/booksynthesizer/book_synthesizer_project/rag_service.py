import os
import argparse
import logging
from typing import List, Dict, Any, Optional, TypedDict

from langchain_openai import ChatOpenAI
from langchain_community.chat_models import ChatOllama
from langchain.vectorstores import Chroma
from langchain.embeddings import OpenAIEmbeddings, HuggingFaceEmbeddings
from langchain.docstore.document import Document

from langgraph.graph import StateGraph, END

# Re-use embedding & split logic from the project
from .components import SourceProcessor  # only for embeddings

logger = logging.getLogger("RAGService")


class RAGState(TypedDict):
    question: str
    preprocessed_question: str
    retrieved_docs: List[Document]
    answer_markdown: str


class RAGService:
    """LangGraph-powered RAG agent that answers questions over a project's books & chapters."""

    def __init__(self,
                 project_id: str,
                 vector_store_base_dir: str = "vector_stores_lg_v2",
                 use_local_llm: bool = False,
                 embedding_model_name: str = "openai",
                 max_passages: int = 6):
        self.project_id = project_id
        self.vector_store_dir = os.path.join(vector_store_base_dir, project_id)
        self.max_passages = max_passages
        self.embeddings = self._init_embeddings(embedding_model_name)
        self.vector_stores = self._load_vector_stores()
        self.llm = self._init_llm(use_local_llm)
        self.graph_app = self._build_graph()

    # ------------------------------------------------------------------
    # Initialisation helpers
    # ------------------------------------------------------------------
    def _init_embeddings(self, name: str):
        if name == "openai":
            if not os.getenv("OPENAI_API_KEY"):
                raise EnvironmentError("OPENAI_API_KEY must be set for OpenAI embeddings.")
            return OpenAIEmbeddings()
        # Otherwise assume HF model name
        return HuggingFaceEmbeddings(model_name=name)

    def _init_llm(self, use_local_llm: bool):
        if use_local_llm:
            logger.info("Using local LLM via Ollama (Llama3)")
            return ChatOllama(model="llama3")
        logger.info("Using OpenAI gpt-4o-preview for generation")
        return ChatOpenAI(model="gpt-4o-preview", temperature=0.2)

    def _load_vector_stores(self) -> List[Chroma]:
        stores: List[Chroma] = []
        if not os.path.isdir(self.vector_store_dir):
            raise FileNotFoundError(f"Vector-store dir not found for project: {self.vector_store_dir}")
        for sub in os.listdir(self.vector_store_dir):
            candidate = os.path.join(self.vector_store_dir, sub)
            if os.path.isdir(candidate):
                try:
                    stores.append(Chroma(persist_directory=candidate, embedding_function=self.embeddings))
                except Exception as e:
                    logger.warning(f"Could not load Chroma collection at {candidate}: {e}")
        if not stores:
            raise ValueError("No vector stores could be loaded – have you run the main synthesiser yet?")
        logger.info(f"Loaded {len(stores)} Chroma collections for RAG.")
        return stores

    # ------------------------------------------------------------------
    # LangGraph nodes
    # ------------------------------------------------------------------
    def node_preprocess(self, state: RAGState) -> RAGState:
        q = state["question"].strip()
        state["preprocessed_question"] = q.lower()
        return state

    def node_retrieve(self, state: RAGState) -> RAGState:
        query = state["preprocessed_question"]
        docs: List[Document] = []
        for store in self.vector_stores:
            try:
                docs.extend(store.similarity_search(query, k=self.max_passages * 2))  # over-fetch
            except Exception as e:
                logger.error(f"Similarity search failed: {e}")
        # Deduplicate by page + source metadata
        seen = set()
        unique_docs = []
        for d in docs:
            uid = (d.metadata.get("source_id"), d.metadata.get("page", d.metadata.get("chunk_id")))
            if uid in seen:
                continue
            seen.add(uid)
            unique_docs.append(d)
            if len(unique_docs) >= self.max_passages:
                break
        state["retrieved_docs"] = unique_docs
        return state

    def node_generate(self, state: RAGState) -> RAGState:
        docs = state["retrieved_docs"]
        context_blocks = []
        for idx, doc in enumerate(docs, 1):
            prefix = f"<doc{idx}>"
            context_blocks.append(f"{prefix} {doc.page_content.strip()}")
        context_str = "\n\n".join(context_blocks)
        prompt = (
            "You are a knowledgeable assistant answering questions using the provided context. "
            "If the answer is not contained in the context, say 'I don't know'.\n\n"
            f"Context:\n{context_str}\n\n"
            f"Question: {state['question']}\nAnswer in Markdown. Cite sources as [n] where n=doc number."
        )
        response = self.llm.invoke(prompt)
        state["answer_markdown"] = str(response)
        return state

    def _build_graph(self):
        g = StateGraph(RAGState)
        g.add_node("preprocess", self.node_preprocess)
        g.add_node("retrieve", self.node_retrieve)
        g.add_node("generate", self.node_generate)

        g.set_entry_point("preprocess")
        g.add_edge("preprocess", "retrieve")
        g.add_edge("retrieve", "generate")
        g.add_edge("generate", END)
        return g.compile()

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------
    def ask(self, question: str) -> Dict[str, Any]:
        init_state: RAGState = {
            "question": question,
            "preprocessed_question": "",
            "retrieved_docs": [],
            "answer_markdown": ""
        }
        final_state = self.graph_app.invoke(init_state)
        docs_meta = [d.metadata for d in final_state["retrieved_docs"]]
        return {
            "answer_markdown": final_state["answer_markdown"],
            "citations": docs_meta
        }


# ----------------------------------------------------------------------
# CLI
# ----------------------------------------------------------------------

def main():
    logging.basicConfig(level=logging.INFO,
                        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")

    parser = argparse.ArgumentParser(description="RAG Q&A over synthesised books")
    parser.add_argument("--project_id", required=True, help="Existing project ID")
    parser.add_argument("--question", required=True, help="Question to ask")
    parser.add_argument("--use_local_llm", action="store_true", help="Use local Llama via Ollama")
    parser.add_argument("--embedding_model", default="openai", help="Embedding model name")
    parser.add_argument("--k", type=int, default=6, help="Max passages to inject into context")
    args = parser.parse_args()

    service = RAGService(project_id=args.project_id,
                         use_local_llm=args.use_local_llm,
                         embedding_model_name=args.embedding_model,
                         max_passages=args.k)
    result = service.ask(args.question)
    print("\n=== Answer ===\n")
    print(result["answer_markdown"])
    print("\n=== Citations ===\n")
    for idx, meta in enumerate(result["citations"], 1):
        print(f"[{idx}] {meta}")


if __name__ == "__main__":
    main() 