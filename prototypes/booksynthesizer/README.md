# BookSynthesizer

BookSynthesizer is a LangGraph prototype that drafts a book from several source documents. It pauses for a person to approve the outline and each chapter.

The supervisor command-line tool described in the docs is planned, not included. No source books are included.

1.  **[Introduction](./docs/01_introduction.md):** Covers the project's main goal and the core theoretical principles behind the agent's design.
2.  **[System Architecture](./docs/02_architecture.md):** Provides an overview of the system's architecture, detailing the key Python modules and their responsibilities (data models, database utilities, processing components, etc.).
3.  **[Agent Workflow](./docs/03_agent_workflow.md):** Explains the step-by-step process flow managed by LangGraph, from initial source processing to final book compilation, including iterative loops for refinement.
4.  **[Human Supervision](./docs/04_human_supervision.md):** Details how a human supervisor interacts with the agent, primarily through the `supervisor_cli.py` tool, to approve outlines, review chapter drafts, and provide feedback.
5.  **[Setup and Usage](./docs/05_setup_and_usage.md):** Contains instructions for setting up the necessary environment, installing dependencies, and running the main book synthesizer agent via its command-line interface.
6.  **[RAG Q&A System](./docs/06_rag_system.md):** Describes how to ask questions against the knowledge base and the architecture of the retrieval-augmented generation service.

