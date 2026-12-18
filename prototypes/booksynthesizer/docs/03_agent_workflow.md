# 3. Agent Workflow

This chapter dives into how **BookSynthesizer V2** orchestrates the writing process as a **LangGraph** – a stateful, declarative workflow where each node is an isolated, testable function.

---

## 3.1 GraphState

All nodes share and mutate a single `GraphState` object (a `TypedDict`).  Key fields:

| Field | Type | Meaning |
|-------|------|---------|
| `project_id` | `str` | Primary key used in SQLite and for locating artefacts on disk. |
| `project_data_cache` | `ProjectData` | Latest *authoritative* snapshot of the row from SQLite. |
| `current_source_processing_idx` | `int` | Index of the next source to embed/split. |
| `chapter_ids_to_process_queue` | `List[str]` | FIFO queue of chapter IDs that still require work during this run. |
| `current_chapter_id_active` | `Optional[str]` | Chapter currently being planned / drafted / revised. |
| `current_chapter_draft_cache` | `Optional[BookSection]` | The same chapter but as a full object – convenient for nodes. |
| `chapter_revision_attempts_left` | `int` | Guard against infinite loops (defaults to 3). |
| `outline_revision_attempts_left` | `int` | Same for outline replanning (defaults to 2). |
| `supervisor_feedback_content` | `Optional[str]` | The textual feedback supplied by a human (if any). |
| `trigger_outline_replan` | `bool` | Flag set by feedback processing nodes to reroute control-flow.

> Only *small* pieces of state live in memory.  All large text (chapters, concepts, embeddings) is stored in the DB or Chroma.

---

## 3.2 Nodes & Edges (Happy-Path)

Below is the nominal order of execution.  Conditional edges may skip or loop nodes.

1. **`initialize_project`** – Load existing row from SQLite *or* create a new one, then seed initial state.
2. **`process_one_source`** (loops) – For each un-processed book: split → embed → store vectors.
3. **`extract_knowledge`** – Query every vector store, cluster salient concepts, enrich with LLM.
4. **`develop_or_refine_outline`** – Use concepts + human feedback (if any) to propose or revise the outline.
5. **`request_outline_approval`** – Sets status to `WAITING_FOR_HUMAN_INPUT`; the graph pauses here until re-run.
6. **`process_human_outline_feedback`** – Checks DB flags: approved? rejected?  Decides whether to proceed or to loop back to step 4.
7. **`select_next_chapter`** – Scans outline, pushes all *unfinished* chapter IDs into a queue and pops the first one.
8. **`plan_chapter_content`** – Generates a bullet-point plan by mixing outline + concepts + semantic passages from vectors.
9. **`write_chapter_draft`** – Expands the plan into full Markdown prose.
10. **`request_chapter_approval`** – Same pattern as step 5 but per chapter.
11. **`process_human_chapter_feedback`** – Uses DB flags to branch:
    * Approved → `finalize_chapter`  
    * Rejected → `revise_chapter_draft` (decrements `chapter_revision_attempts_left`)
12. **`revise_chapter_draft`** – LLM rewrites the chapter incorporating supervisor feedback, then loops back to step 10.
13. **`finalize_chapter`** – Marks the chapter `COMPLETED` and returns to step 7 until the queue is empty.
14. **`final_book_review_and_compile`** – Once *all* chapters are done, concatenates them, produces a Table-of-Contents, and closes the project.

---

## 3.3 Control-Flow Diagram (ASCII)

```
             ┌────────────────────┐
             │ initialize_project │
             └──────────┬─────────┘
                        │
                        ▼
             ┌────────────────────┐
    (loop)   │ process_one_source │◄────┐
             └──────────┬─────────┘     │ no more
                        │               │ sources
                        ▼               │
             ┌────────────────────┐     │
             │ extract_knowledge  │─────┘
             └──────────┬─────────┘
                        ▼
             ┌────────────────────┐
             │ develop_outline    │◄─────────────────────────┐
             └──────────┬─────────┘                          │ reject + attempts left
                        │ approve                            │
                        ▼                                    │
             ┌────────────────────┐         replan?          │
             │ request_outline_ap │──────────────┬───────────┘
             └──────────┬─────────┘              │
                        ▼                        ▼
             ┌────────────────────┐     ┌────────────────────┐
             │ select_next_chap   │     │   fail project      │ (if attempts == 0)
             └──────────┬─────────┘     └────────────────────┘
                        │ none left
                        ▼
             ┌────────────────────┐
             │ final_compile      │
             └────────────────────┘
```

> The actual implementation uses LangGraph's `StateGraph` API; ASCII above is for intuition only.

---

## 3.4 Failure & Retry Policies

* **Outline** – 2 max replans.  After that the project moves to `FAILED`.
* **Chapter** – 3 max rewrites.  After that the chapter is marked `REJECTED` but the rest of the book can proceed.
* Any uncaught exception is logged to `ProjectData.error_log_json` and the current node gracefully exits so that the graph can continue where possible.

---

## 3.5 Idempotency & Resumability

Each node performs *existence checks* before heavy work (e.g., embeds are skipped if a vector store already exists).  This makes the graph safe to re-run many times – essential for human-in-the-loop workflows where the agent is frequently paused.

---

*Next section → [Human Supervision](./04_human_supervision.md)* 