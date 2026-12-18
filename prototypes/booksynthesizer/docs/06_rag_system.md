# 6. RAG Q&A

`rag_service.py` answers questions over a project's stored sources. It needs vector stores from an earlier synthesizer run.

## Agentic Design with LangGraph

| Node | Purpose |
|------|---------|
| `preprocess` | Trim whitespace, lower-case, normalise the question. |
| `retrieve` | Fan-out similarity search across **all** Chroma collections associated with the project and return at most `k` unique passages. |
| `generate` | Single LLM call that receives the question + context and produces markdown answer with inline numeric citations. |
| **END** | Return the final state `{answer_markdown, citations}` to the caller.

There is no loop in this minimal graph, but we still leverage LangGraph because it gives us:
1.  **Shared State** (`RAGState`) so each node is clean & testable.
2.  **Composable edges** – future additions (e.g. `rerank`, `summarise_context`, `stream_answer`) are a one-liner.
3.  **Observability** – plug in LangGraph's callbacks for tracing.
