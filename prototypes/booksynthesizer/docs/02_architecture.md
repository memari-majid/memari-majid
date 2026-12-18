# 2. System Architecture

This section gives a bird's-eye view of how **BookSynthesizer V2** is organised in code and how data flows through the system.

---

## 2.1 Repository Layout

```
book/
 ├─ book_synthesizer_project/        # Python package that implements the agent
 │   ├─ data_models.py               # Typed-dataclasses shared by all modules
 │   ├─ db_utils.py                  # Thin SQLite wrapper (persistence)
 │   ├─ components.py                # Re-usable, stateless processing components
 │   ├─ synthesizer_graph.py         # LangGraph node & edge definitions
 │   └─ main_synthesizer.py          # CLI entry-point for running the agent
 ├─ docs/                            # This documentation
 │   └─ …
 ├─ Chapters/                        # Human-approved, compiled markdown chapters (output)
 ├─ vector_stores_lg_v2/             # Per-source Chroma indexes (generated)
 └─ output_book_lg_v2/               # Logs & artefacts per project (generated)
```

> Only `book_synthesizer_project/` is shipped in Git. Everything else is either documentation or run-time output.

---

## 2.2 Core Python Modules

| Module | Purpose |
|--------|---------|
| `data_models.py` | Defines strongly-typed dataclasses: `BookSource`, `BookConcept`, `BookSection`, `BookOutline`, `ProjectData`, and an Enum `TaskStatus`.  All JSON serialisation / deserialisation goes through these models so that state is always well-structured. |
| `db_utils.py` | Wraps a small SQLite database (`book_synthesizer_projects_v2.db`).  It stores one row per project plus a simple key-value table for vector-store paths.  Helper functions: `init_db`, `save_project`, `load_project`, `update_project_task_status`. |
| `components.py` | Stateless helpers that perform heavy LLM work.  Five major classes: `SourceProcessor`, `KnowledgeExtractor`, `EnhancedBookPlanner`, `ContentWriter`, `BookCompiler`.  They can be unit-tested independently from the LangGraph. |
| `synthesizer_graph.py` | Glue code that wires the components into a **LangGraph**.  It defines `GraphState`, declares ~15 graph nodes, the conditional edges that connect them, and the iteration limits. |
| `main_synthesizer.py` | Thin CLI wrapper that parses arguments, stages initial sources, instantiates `BookSynthesizerLangGraphV2`, and calls `.run()`. |
| *(planned)* `supervisor_cli.py` | A complementary CLI that reads/updates the DB so that a human can approve or reject outlines/chapters without needing to edit JSON manually. |
| `rag_service.py` *(planned)* | Lightweight Retrieval-Augmented Generation service that exposes `/ask` (CLI & REST).  Uses the existing Chroma stores plus compiled chapters to answer free-form questions with citations. |

---

## 2.3 Runtime Data Flow (High-Level)

```
┌─────────────┐   (1) PDFs, EPUBs, MD…
│  Sources    │──────────────► SourceProcessor ─┐
└─────────────┘                                 │  embeds + splits
                                                ▼
                                          Chroma DBs (per source)
                                                │
                                                ▼
     KnowledgeExtractor  ◄── similarity search ─┘
            │                              
            ▼ (2)              
  JSON {concepts}  ➜ EnhancedBookPlanner ➜ BookOutline (JSON)
            │                                    │
            ▼                                    ▼
      ContentWriter (loop per chapter)     Human Supervisor
            │                                    │
            ▼                                    │
   Draft / Revision cycles (LangGraph)  ◄────────┘
            │
            ▼
     BookCompiler ➜ Markdown files + TOC
```

Numbers denote the logical order of operations during the **first** pass.  The graph may loop back for revisions.

---

## 2.4 Persisted State

* **SQLite** keeps a single row per project containing JSON columns for: sources, extracted concepts, outline, per-chapter status, error log, etc.
* **Chroma** stores vector embeddings for every processed source document; paths are stored in the DB so they can be re-opened on subsequent runs.
* **File system** stores:
  * project-scoped logs under `output_book_lg_v2/<project_name>/`
  * compiled markdown chapters under `Chapters/` (default, can be customised)
  * intermediate chapter plans/drafts (for inspection)

This three-layer persistence strategy allows the agent to be stopped and resumed at any time.

---

## 2.5 Key Dependencies

* **LangChain** – prompt templates, embeddings, Chroma integration.
* **LangGraph** – declarative, state-driven workflow engine (papers over asyncio & control-flow).
* **SQLite** – zero-config persistence.
* **Chroma** – lightweight vector database.
* **OpenAI GPT-4-turbo** (default) **or** **Ollama/Llama3** (optional `--use_local_llm`).

---

## 2.6 Extensibility Points

1. **LLM Swap-out** – supply `--use_local_llm` or modify the constructor to inject any `ChatModel`.
2. **Custom Embeddings** – pass a HuggingFace model name via `--embedding_model`.
3. **New Workflow Steps** – create another component and add a node + edges in `synthesizer_graph.py`.
4. **Alternative Storage** – replace `db_utils.py` with a Postgres flavour; the rest of the code only relies on the helper functions.

---

*Next section → [Agent Workflow](./03_agent_workflow.md)* 