# 5. Setup & Usage

This guide walks you through installing dependencies, setting environment variables, and running **BookSynthesizer V2** from the command line.

---

## 5.1 Prerequisites

* **Python 3.10+**  
  The code relies on modern typing features (`TypedDict`, `Annotations`) and f-strings.
* **Git** (for cloning the repo)
* **OpenAI account** *(optional but recommended)* or **Ollama** if you prefer a local model.

> macOS users: The default Python from Homebrew works fine.  Linux/Windows users can use `pyenv` or Anaconda.

---

## 5.2 Quick Installation

```bash
# 1) Clone
$ git clone https://github.com/memari-majid/memari-majid.git
$ cd memari-majid/prototypes/booksynthesizer

# 2) Create a virtual env
$ python3 -m venv .venv
$ source .venv/bin/activate  # Windows: .venv\Scripts\activate

# 3) Install dependencies
$ pip install -U pip wheel
$ pip install -r requirements.txt   # provided later; see below for list

# 4) Set your OpenAI key (skip if using Ollama)
$ export OPENAI_API_KEY="sk-..."
```

Minimal `requirements.txt` (if you run `pip install` manually):

```
langchain>=0.1.20
langgraph>=0.0.30
langchain-openai>=0.1.5
langchain-community>=0.1.0
chromadb>=0.4.24
pypdf2>=3.0.1
python-docx>=1.1.0
pdfminer.six>=20221105
python-dotenv>=1.0.1
```

If you want a **local** model:

```
ollama==0.1.7   # Plus the Llama3 model: ollama pull llama3
```

---

## 5.3 Running the Agent

### 5.3.1 First-time Project

```bash
python -m book_synthesizer_project.main_synthesizer \
   --project_name "AI Ethics Compendium" \
   --source_folder ./my_sources \
   --output_dir ./output_book_lg_v2 \
   --vector_store_dir ./vector_stores_lg_v2
```

Flags explained:

* `--project_name` – Human-readable label; also slugged into a folder name.
* `--source_folder` – Directory containing PDFs, EPUBs, Markdown … Every run only adds *new* files.
* `--sources` – Alternative: pass explicit file paths.
* `--use_local_llm` – Connects to Ollama instead of OpenAI.
* `--embedding_model` – `openai` (default) or any SBERT model, e.g. `all-MiniLM-L6-v2`.

The script returns a **project_id**; copy it – you'll need it to resume or supervise.

### 5.3.2 Resuming a Project

```bash
python -m book_synthesizer_project.main_synthesizer --project_id <PID>
```

The agent picks up exactly where it left off because every node checks the DB before doing work.

### 5.3.3 Supervisor Actions

While the agent is **waiting for human input**, run (once available):

```bash
python supervisor_cli.py status --project_id <PID>
python supervisor_cli.py approve_outline --project_id <PID>
```

Run the main synthesiser again to continue.

---

## 5.4 Output Folders

| Path | What you'll find |
|------|------------------|
| `output_book_lg_v2/<project>/` | `*_graph_log.txt`, intermediate JSON, and working drafts. |
| `vector_stores_lg_v2/<project_id>/<source_id>/` | Chroma DB for that source. |
| `Chapters/` | Finalised Markdown of every chapter + `Table_of_Contents.md`.  Ready for Pandoc → PDF/EPUB. |

---

## 5.5 Uninstallation / Clean-up

* Delete the `.venv` directory.
* Remove `book_synthesizer_projects_v2.db` if you want a fresh DB.
* Delete `output_book_lg_v2/` and `vector_stores_lg_v2/` to free disk space.

---

Happy synthesising! 🎉 