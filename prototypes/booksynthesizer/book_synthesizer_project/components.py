import os
import re
import json
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
from tqdm import tqdm

# LangChain and related imports
from langchain.document_loaders import (
    PyPDFLoader, UnstructuredEPubLoader, 
    UnstructuredMarkdownLoader, TextLoader
)
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.vectorstores import Chroma
from langchain.embeddings import OpenAIEmbeddings, HuggingFaceEmbeddings
from langchain_openai import ChatOpenAI 
# from langchain_community.chat_models import ChatOllama # Keep if local LLM option is desired in components directly
from langchain.prompts import ChatPromptTemplate
from langchain.schema import Document
from langchain.chains import LLMChain
from langchain.utilities import WikipediaAPIWrapper

# Assuming data_models.py is in the same directory or accessible in PYTHONPATH
from .data_models import BookSource, BookConcept, BookSection, BookOutline, TaskStatus

# === Component Classes ===

class SourceProcessor:
    def __init__(self, embedding_model_name="openai"):
        self.logger = logging.getLogger("BookSynthesizer.SourceProcessor")
        if embedding_model_name == "openai":
            if not os.getenv("OPENAI_API_KEY"):
                 self.logger.warning("OPENAI_API_KEY not set. OpenAI embeddings will fail.")
            self.embeddings = OpenAIEmbeddings()
        else: 
            self.embeddings = HuggingFaceEmbeddings(model_name=embedding_model_name if embedding_model_name != "openai" else "all-MiniLM-L6-v2")
            self.logger.info(f"Using HuggingFace embeddings: {embedding_model_name if embedding_model_name != 'openai' else 'all-MiniLM-L6-v2'}")

        self.text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200, separators=["\n\n", "\n", ". ", " ", ""])
        self.format_loaders = {"pdf": PyPDFLoader, "epub": UnstructuredEPubLoader, "md": UnstructuredMarkdownLoader, "txt": TextLoader}

    def add_source(self, path: str, title: Optional[str] = None, author: Optional[str] = None) -> BookSource:
        file_ext = Path(path).suffix.lower().replace('.', '')
        if file_ext not in self.format_loaders: raise ValueError(f"Unsupported file format: {file_ext}")
        final_title = title or Path(path).stem.replace("_", " ").title()
        source = BookSource(title=final_title, author=author or "Unknown", path=path, format=file_ext)
        self.logger.info(f"Source object created: {source.title} ({source.format})")
        return source

    def process_source(self, source: BookSource, vector_store_base_dir: str) -> Tuple[BookSource, Optional[Chroma]]:
        self.logger.info(f"Processing source: {source.title} from path {source.path}")
        try:
            loader_class = self.format_loaders.get(source.format)
            if not loader_class:
                self.logger.error(f"No loader for format {source.format} in source {source.title}")
                return source, None
            loader = loader_class(source.path)
            documents = loader.load()
            self.logger.info(f"Loaded {len(documents)} document segments from {source.title}")
        except Exception as e:
            self.logger.error(f"Failed to load {source.path} with {source.format} loader: {e}", exc_info=True)
            return source, None

        if not documents:
            self.logger.warning(f"No documents loaded from {source.path}. Skipping vectorization.")
            return source, None

        chunks = self.text_splitter.split_documents(documents)
        self.logger.info(f"Split {source.title} into {len(chunks)} chunks")
        
        for chunk in chunks:
            chunk.metadata["source_title"] = source.title 
            chunk.metadata["source_author"] = source.author
            chunk.metadata["source_format"] = source.format
        
        vs_path = os.path.join(vector_store_base_dir, source.id) 
        os.makedirs(vs_path, exist_ok=True)
        
        try:
            vector_store = Chroma.from_documents(documents=chunks, embedding=self.embeddings, persist_directory=vs_path)
            vector_store.persist()
            source.processed = True
            self.logger.info(f"Processed and vectorized: {source.title} to {vs_path}")
            return source, vector_store
        except Exception as e:
            self.logger.error(f"Failed to create or persist vector store for {source.title}: {e}", exc_info=True)
            return source, None


class KnowledgeExtractor:
    def __init__(self, llm):
        self.logger = logging.getLogger("BookSynthesizer.KnowledgeExtractor")
        self.llm = llm
        self.concept_extraction_chain = self._create_concept_extraction_chain()
        self.concept_enrichment_chain = self._create_concept_enrichment_chain()
        self.wikipedia = WikipediaAPIWrapper()

    def _create_concept_extraction_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are a knowledgeable research assistant extracting key concepts from texts. Identify important, non-trivial concepts that represent significant ideas."),
            ("user", "Extract the 3-5 most important concepts from this text passage. For each concept: 1) Provide a clear name 2) Write a concise definition/explanation 3) Rate its importance from 1-10. FORMAT AS JSON: ```json\n[{{\"name\": \"Concept name\", \"description\": \"Brief explanation\", \"importance\": importance_score}}, ... ]\n``` TEXT PASSAGE:\n{text}")
        ])
        return LLMChain(llm=self.llm, prompt=prompt)

    def _create_concept_enrichment_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are a knowledgeable research assistant enriching information about concepts."),
            ("user", "Enrich the following concept with: 1) 2-3 related concepts 2) 1-2 clear examples. CONCEPT:\n{concept_name}: {concept_description}. FORMAT AS JSON: ```json\n{{\"related_concepts\": [], \"examples\": []}}\n```")
        ])
        return LLMChain(llm=self.llm, prompt=prompt)

    def extract_concepts_from_source(self, vector_store: Chroma, source: BookSource) -> Dict[str, BookConcept]:
        self.logger.info(f"Extracting concepts from: {source.title}")
        queries = ["main themes and concepts", "key ideas and frameworks", "important theories", "fundamental principles"]
        source_concepts = {}
        for query in queries:
            try:
                chunks = vector_store.similarity_search(query, k=3)
                for chunk in tqdm(chunks, desc=f"Querying '{query}' in {source.title}", leave=False, unit="chunk"):
                    if len(chunk.page_content.strip()) < 150: continue
                    result_str = self.concept_extraction_chain.run(text=chunk.page_content)
                    json_match = re.search(r'```json\s*(.*?)\s*```', result_str, re.DOTALL)
                    if json_match:
                        extracted_items = json.loads(json_match.group(1))
                        for item in extracted_items:
                            name = item.get("name", "").strip()
                            desc = item.get("description", "").strip()
                            imp = item.get("importance", 3)
                            if len(name) < 3 or name.lower() in ["the", "a", "an", "is", "of", "to", "in"]: continue
                            if name not in source_concepts:
                                source_concepts[name] = BookConcept(name=name, description=desc, importance=imp, source_books=[source.title])
                            else:
                                if source.title not in source_concepts[name].source_books:
                                    source_concepts[name].source_books.append(source.title)
                                if imp > source_concepts[name].importance:
                                    source_concepts[name].importance = imp
            except Exception as e:
                self.logger.warning(f"Concept extraction error for query '{query}' in {source.title}: {e}. Raw: {result_str[:200] if 'result_str' in locals() else 'N/A'}")
        self.logger.info(f"Extracted {len(source_concepts)} raw concepts from {source.title}")
        return source_concepts

    def enrich_concepts(self, concepts_dict: Dict[str, BookConcept]) -> Dict[str, BookConcept]:
        self.logger.info(f"Enriching {len(concepts_dict)} concepts.")
        sorted_concepts_list = sorted(concepts_dict.values(), key=lambda c: (c.importance, len(c.source_books)), reverse=True)
        concepts_to_enrich_list = sorted_concepts_list[:min(30, len(sorted_concepts_list))]

        for concept_obj in tqdm(concepts_to_enrich_list, desc="Enriching concepts", leave=False, unit="concept"):
            try:
                result_str = self.concept_enrichment_chain.run(concept_name=concept_obj.name, concept_description=concept_obj.description)
                json_match = re.search(r'```json\s*(.*?)\s*```', result_str, re.DOTALL)
                if json_match:
                    enrichment_data = json.loads(json_match.group(1))
                    concept_obj.related_concepts.extend(e for e in enrichment_data.get("related_concepts", []) if e not in concept_obj.related_concepts)
                    concept_obj.examples.extend(e for e in enrichment_data.get("examples", []) if e not in concept_obj.examples)
            except Exception as e:
                self.logger.warning(f"Concept enrichment error for {concept_obj.name}: {e}")
        return concepts_dict


class EnhancedBookPlanner:
    def __init__(self, llm):
        self.logger = logging.getLogger("BookSynthesizer.EnhancedBookPlanner")
        self.llm = llm
        self.comprehensive_concept_chain = self._create_comprehensive_book_concept_chain()
        self.comprehensive_outline_chain = self._create_comprehensive_outline_chain()
        self.section_plan_chain = self._create_section_planning_chain()

    def _create_comprehensive_book_concept_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are a master strategist and editor, creating a concept for a NEW, COMPREHENSIVE book from multiple sources. Focus on synthesis, unique value, and a coherent narrative."),
            ("user", "SOURCES: {source_list}\nKEY CONCEPTS (Name: Description (Sources)): {key_concepts_synthesis}\nDevise a book concept: 1. Overarching themes & central narrative. 2. Clear scope: comprehensive yet focused. 3. Unique angle/contribution. 4. Compelling title, subtitle, detailed 3-paragraph description. 5. Target audience & writing style. 6. 3-5 core 'synthesized themes'. FORMAT AS JSON: ```json\n{{\"title\": \"...\", \"subtitle\": \"...\", \"description\": \"...\", \"target_audience\": \"...\", \"writing_style\": \"...\", \"central_narrative_thread\": \"...\", \"unique_contribution\": \"...\", \"synthesized_themes\": []}}\n```")
        ])
        return LLMChain(llm=self.llm, prompt=prompt)

    def _create_comprehensive_outline_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are an expert curriculum designer and book outliner. Create a detailed, logical chapter outline for comprehensive topic coverage, ensuring chapters build upon each other."),
            ("user", "BOOK CONCEPT:\nTitle: {title}\nSubtitle: {subtitle}\nNarrative: {central_narrative}\nSynthesized Themes: {synthesized_themes_list}\nRaw Concepts (for reference): {raw_concepts_list}\nCreate a chapter outline (10-15 chapters). For each chapter: Title, 1-2 sentence description, 3-5 key sub-topics/questions, primary synthesized theme it supports, estimated word count (e.g., 3000-5000). Include intro, core content, and conclusion chapters. FORMAT AS JSON: ```json\n{{\"overall_estimated_word_count\": total, \"chapters\": [{{\"chapter_order\": 1, \"title\": \"...\", \"description\": \"...\", \"key_sub_topics\": [], \"primary_synthesized_theme\": \"...\", \"estimated_word_count\": 4000}}, ... ]}}\n```")
        ])
        return LLMChain(llm=self.llm, prompt=prompt)

    def _create_section_planning_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are an expert book editor planning individual book sections in detail."),
            ("user", "Plan this book section: Title: {section_title}, Type: {section_type}. Key Concepts: {key_concepts}. Source Material (excerpts): {source_excerpts}. Create a plan covering: clear points, concept integration, source use, flow, examples/quotes. FORMAT AS JSON: ```json\n{{\"content_plan\": [{{\"element\": \"intro\", \"content\": \"...\"}}, ...], \"estimated_word_count\": N, \"notes\": \"...\"}}\n```")
        ])
        return LLMChain(llm=self.llm, prompt=prompt)

    def develop_comprehensive_book_concept(self, sources: List[BookSource], all_concepts: Dict[str, BookConcept]) -> Dict:
        self.logger.info("Developing comprehensive book concept...")
        source_list_str = "\n".join([f"- {s.title} (Author: {s.author or 'N/A'})" for s in sources])
        concepts_synthesis_list = sorted(all_concepts.values(), key=lambda c: (c.importance, len(c.source_books)), reverse=True)[:40]
        concepts_synthesis_str = "\n".join([
            f"- {c.name}: {c.description[:100]}... (Importance: {c.importance}, Sources: {', '.join(c.source_books[:2])}{'...' if len(c.source_books)>2 else ''})"
            for c in concepts_synthesis_list
        ])
        try:
            result_str = self.comprehensive_concept_chain.run(source_list=source_list_str, key_concepts_synthesis=concepts_synthesis_str)
            json_match = re.search(r'```json\s*(.*?)\s*```', result_str, re.DOTALL)
            concept_dict = json.loads(json_match.group(1) if json_match else result_str)
            self.logger.info(f"Comprehensive book concept developed: {concept_dict.get('title')}")
            return concept_dict
        except Exception as e:
            self.logger.error(f"Error parsing comprehensive book concept: {e}\nRaw attempt: {result_str[:500] if 'result_str' in locals() else 'N/A'}")
            return {"title": "Error in Concept Generation", "description": str(e), "synthesized_themes": []}

    def generate_comprehensive_outline(self, book_concept_dict: Dict, all_concepts: Dict[str, BookConcept]) -> BookOutline:
        self.logger.info(f"Generating comprehensive outline for: {book_concept_dict.get('title')}")
        raw_concepts_list_str = "\n".join([f"- {name}: {c.description[:80]}..." for name, c in all_concepts.items()])
        synthesized_themes_list_str = ", ".join(book_concept_dict.get("synthesized_themes", []))
        
        try:
            result_str = self.comprehensive_outline_chain.run(
                title=book_concept_dict.get('title', 'Default Title'), 
                subtitle=book_concept_dict.get('subtitle', ''),
                central_narrative=book_concept_dict.get('central_narrative_thread', 'N/A'),
                synthesized_themes_list=synthesized_themes_list_str, 
                raw_concepts_list=raw_concepts_list_str
            )
            json_match = re.search(r'```json\s*(.*?)\s*```', result_str, re.DOTALL)
            outline_data = json.loads(json_match.group(1) if json_match else result_str)
            sections = []
            for ch_data in outline_data.get("chapters", []):
                chapter_desc_lower = ch_data.get("description", "").lower()
                sub_topics_lower = [st.lower() for st in ch_data.get("key_sub_topics", [])]
                assigned_concepts = [
                    name for name, c_obj in all_concepts.items() 
                    if name.lower() in chapter_desc_lower or any(sub_topic in name.lower() for sub_topic in sub_topics_lower)
                ][:5] # Limit concepts per chapter for focus

                sections.append(BookSection(
                    title=ch_data.get("title", "Untitled Chapter"), 
                    content="", # Plan will go here first
                    concepts=assigned_concepts,
                    source_references=[], 
                    section_type="chapter", 
                    order=ch_data.get("chapter_order", len(sections) + 1),
                    description_from_outline=ch_data.get("description")
                ))
            
            final_outline = BookOutline(
                title=book_concept_dict.get("title", "Untitled Book"), 
                subtitle=book_concept_dict.get("subtitle", ""),
                author=book_concept_dict.get("author", "AI Synthesizer V2"), 
                description=book_concept_dict.get("description", ""),
                sections=sections, 
                concepts=list(all_concepts.keys()), # All concepts available to book
                audience=book_concept_dict.get("target_audience", "General"), 
                style=book_concept_dict.get("writing_style", "Informative"),
                estimated_word_count=outline_data.get("overall_estimated_word_count", sum(s.estimated_word_count for s in sections if hasattr(s, 'estimated_word_count')) or 50000 ),
                central_narrative_thread=book_concept_dict.get("central_narrative_thread"),
                unique_contribution=book_concept_dict.get("unique_contribution"),
                synthesized_themes=book_concept_dict.get("synthesized_themes", [])
            )
            self.logger.info(f"Comprehensive outline generated with {len(sections)} chapters.")
            return final_outline
        except Exception as e:
            self.logger.error(f"Error parsing comprehensive outline: {e}\nRaw attempt: {result_str[:500] if 'result_str' in locals() else 'N/A'}")
            return BookOutline(title=book_concept_dict.get("title", "Error Outline"), subtitle="", author="", description=str(e))

    def plan_section_content(self, section_obj: BookSection, all_concepts: Dict[str, BookConcept], relevant_passages: List[Document]) -> BookSection:
        self.logger.info(f"Planning content for section: {section_obj.title}")
        key_concepts_str = "\n".join([f"- {name}: {all_concepts[name].description}" for name in section_obj.concepts if name in all_concepts])
        source_excerpts_str = "\n\n".join([f"FROM {doc.metadata.get('source_title', 'Unknown')}:\n{doc.page_content[:300]}..." for doc in relevant_passages[:3]]) # Top 3 excerpts
        
        try:
            result_str = self.section_plan_chain.run(
                section_title=section_obj.title, section_type=section_obj.section_type,
                key_concepts=key_concepts_str, source_excerpts=source_excerpts_str
            )
            json_match = re.search(r'```json\s*(.*?)\s*```', result_str, re.DOTALL)
            plan_data = json.loads(json_match.group(1) if json_match else result_str)
            section_obj.content = json.dumps(plan_data.get("content_plan", [{"element":"error", "content":"Plan malformed"}])) # Store plan as JSON string
            self.logger.info(f"Content plan created for section: {section_obj.title}")
        except Exception as e:
            self.logger.error(f"Error parsing section plan for {section_obj.title}: {e}")
            section_obj.content = json.dumps([{"element":"error", "content": "Failed to generate content plan."}])
        return section_obj


class ContentWriter:
    def __init__(self, llm):
        self.logger = logging.getLogger("BookSynthesizer.ContentWriter")
        self.llm = llm
        self.section_writing_chain = self._create_section_writing_chain()
        self.revision_chain = self._create_revision_chain()

    def _create_section_writing_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are an expert book author. Write clear, engaging, well-structured content based on the provided plan and concepts."),
            ("user", "Write a DRAFT for this book section:\nSECTION INFO: Title: {section_title}, Type: {section_type}\nCONTENT PLAN (JSON structured points): {content_plan_json}\nKEY CONCEPTS TO WEAVE IN: {key_concepts_str}\nWRITING STYLE: {writing_style}, TARGET AUDIENCE: {target_audience}\nTARGET LENGTH (approx words): {target_length}\nWrite the complete section text in Markdown.")
        ])
        return LLMChain(llm=self.llm, prompt=prompt)

    def _create_revision_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are an expert book editor. Improve clarity, coherence, conciseness, and impact. Incorporate supervisor feedback if provided."),
            ("user", "Review and improve this DRAFT section:\nTITLE: {section_title}\nSUPERVISOR FEEDBACK (if any): {supervisor_feedback}\nORIGINAL DRAFT:\n{draft_content}\nEDITING GUIDELINES: Improve flow, fix awkward phrasing, ensure logical development, check tone/style, ensure examples support points, clarify complex ideas. Markdown format. Provide the REVISED section.")
        ])
        return LLMChain(llm=self.llm, prompt=prompt)

    def write_section_content(self, section_obj: BookSection, book_outline_obj: BookOutline, all_concepts: Dict[str, BookConcept]) -> BookSection:
        self.logger.info(f"Writing content for section: {section_obj.title}")
        content_plan_str = section_obj.content # Assumes content is a JSON string plan
        if not content_plan_str or not content_plan_str.strip().startswith('['):
             self.logger.warning(f"Content plan for '{section_obj.title}' is missing or not valid JSON. Generating generic content.")
             content_plan_str = json.dumps([{"element":"auto_generate", "content": f"Write a comprehensive overview of {section_obj.title}, discussing its key aspects and relevance, especially related to concepts: {', '.join(section_obj.concepts)}."}])
        
        key_concepts_str = "\n".join([f"- {name}: {all_concepts[name].description}" for name in section_obj.concepts if name in all_concepts])
        target_len = "3000-4000" if section_obj.section_type == "chapter" else "800-1500"

        try:
            generated_content = self.section_writing_chain.run(
                section_title=section_obj.title, section_type=section_obj.section_type,
                content_plan_json=content_plan_str, key_concepts_str=key_concepts_str,
                writing_style=book_outline_obj.style, target_audience=book_outline_obj.audience,
                target_length=target_len
            )
            section_obj.content = generated_content 
            section_obj.word_count = len(generated_content.split())
            section_obj.status = TaskStatus.IN_PROGRESS.value 
            self.logger.info(f"Draft content written for section: {section_obj.title} ({section_obj.word_count} words)")
        except Exception as e:
            self.logger.error(f"Error writing section {section_obj.title}: {e}")
            section_obj.content = f"Error generating content for {section_obj.title}: {e}"
            section_obj.status = TaskStatus.FAILED.value
        return section_obj

    def revise_section_content(self, section_obj: BookSection, supervisor_feedback: Optional[str]=None) -> BookSection:
        self.logger.info(f"Revising section: {section_obj.title}")
        if len(section_obj.content) < 100 and "Error generating content" not in section_obj.content :
            self.logger.warning(f"Content for {section_obj.title} is too short for revision. Skipping.")
            return section_obj
        try:
            revised_content = self.revision_chain.run(
                section_title=section_obj.title,
                draft_content=section_obj.content,
                supervisor_feedback=supervisor_feedback or "Perform general improvements for clarity, coherence, and engagement."
            )
            section_obj.content = revised_content
            section_obj.word_count = len(revised_content.split())
            self.logger.info(f"Revised section: {section_obj.title} ({section_obj.word_count} words)")
        except Exception as e:
            self.logger.error(f"Error revising section {section_obj.title}: {e}")
            # Keep original content if revision fails, or mark as failed revision
        return section_obj

class BookCompiler:
    def __init__(self):
        self.logger = logging.getLogger("BookSynthesizer.BookCompiler")

    def compile_book(self, book_outline_obj: BookOutline, output_dir_path: str) -> str:
        self.logger.info(f"Compiling book: {book_outline_obj.title} into {output_dir_path}")
        os.makedirs(output_dir_path, exist_ok=True)
        
        safe_title = re.sub(r'[^\w\s-]', '', book_outline_obj.title).strip().replace(' ', '_')
        main_toc_file_path = os.path.join(output_dir_path, f"{safe_title}_Table_of_Contents.md")

        front_matter = f"# {book_outline_obj.title}\n\n## {book_outline_obj.subtitle}\n\n*By {book_outline_obj.author}*\n\n---\n\n### About This Book\n\n{book_outline_obj.description}\n\n"
        if book_outline_obj.central_narrative_thread:
            front_matter += f"### Central Theme\n\n{book_outline_obj.central_narrative_thread}\n\n"
        if book_outline_obj.unique_contribution:
            front_matter += f"### Unique Contribution\n\n{book_outline_obj.unique_contribution}\n\n"
        front_matter += "---\n\n## Table of Contents\n\n"
        
        toc_entries = []
        # Ensure sections are sorted by order for compilation
        sorted_sections = sorted(book_outline_obj.sections, key=lambda s: (s.parent_id or s.id, s.order))
        
        chapters_written = {} # Store chapter content to append subsections

        for section_obj in sorted_sections:
            if section_obj.section_type == "chapter":
                safe_title = re.sub(r'[^\w\s-]', '', section_obj.title).strip().replace(' ', '_')
                chapter_file_name = f"{section_obj.order:02d}_{safe_title}.md"
                toc_entries.append(f"{section_obj.order}. [{section_obj.title}]({chapter_file_name})")
                
                chapter_md_content = f"# Chapter {section_obj.order}: {section_obj.title}\n\n"
                if section_obj.description_from_outline:
                     chapter_md_content += f"*{section_obj.description_from_outline}*\n\n"
                chapter_md_content += f"{section_obj.content or 'Content not yet generated.'}\n\n"
                chapters_written[section_obj.id] = {"path": os.path.join(output_dir_path, chapter_file_name), "content": chapter_md_content, "subsections": []}

            elif section_obj.section_type == "section" and section_obj.parent_id in chapters_written:
                # This logic for subsections is simplified; assumes subsections are flat under chapters.
                # For deeply nested sections, a recursive approach would be needed for TOC and content aggregation.
                parent_chapter_data = chapters_written[section_obj.parent_id]
                subsection_title_slug = re.sub(r'[^\w\s-]', '', section_obj.title).strip().replace(' ', '-').lower()
                toc_entries.append(f"    - [{section_obj.title}]({Path(parent_chapter_data['path']).name}#{subsection_title_slug})")
                
                subsection_md_content = f"## {section_obj.title}\n\n"
                if section_obj.description_from_outline:
                    subsection_md_content += f"*{section_obj.description_from_outline}*\n\n"
                subsection_md_content += f"{section_obj.content or 'Content not yet generated.'}\n\n"
                parent_chapter_data["subsections"].append(subsection_md_content)

        # Write chapter files with their subsections
        for chapter_id, data in chapters_written.items():
            full_chapter_content = data["content"] + "".join(data["subsections"])
            with open(data["path"], "w", encoding="utf-8") as f:
                f.write(full_chapter_content)
        
        front_matter += "\n".join(toc_entries) + "\n\n---\n"
        front_matter += f"Target Audience: {book_outline_obj.audience}\nStyle: {book_outline_obj.style}\n"
        front_matter += f"\n*Synthesized by AI ({datetime.now().strftime('%Y-%m-%d')})*\n"

        with open(main_toc_file_path, "w", encoding="utf-8") as f:
            f.write(front_matter)
        
        self.logger.info(f"Book compiled. Main ToC: {main_toc_file_path}. Chapters in: {output_dir_path}")
        return main_toc_file_path 