# 4. Human Supervision

Human-in-the-loop is a first-class feature of **BookSynthesizer V2**.  The agent *pauses itself* at predefined checkpoints and waits for a supervisor to either approve or reject its work.

---

## 4.1 Checkpoints

| Checkpoint | When it triggers | What the human sees |
|------------|-----------------|----------------------|
| **Outline Approval** | After a first (or revised) outline is produced. | A JSON representation of the outline stored in the `book_outline_json` column of the SQLite DB **and** a pretty-printed version in the project log file. |
| **Chapter Approval** | After each chapter draft is written or revised. | Markdown draft saved under `output_book_lg_v2/<project>/drafts/<chapter>.md` and the `content` field of the respective `BookSection` in the DB. |

Each checkpoint sets `ProjectData.status = WAITING_FOR_HUMAN_INPUT` and updates `current_task_name` so monitoring tools instantly know the agent is idle.

---

## 4.2 Supervisor Workflow (CLI)

A simple helper script `supervisor_cli.py` (planned) encapsulates the typical actions.  Until it is merged you can perform the same SQL updates manually or via any SQLite browser.

### 4.2.1 Listing Projects

```bash
python supervisor_cli.py list
```

Shows all rows with their status, creation timestamp, and % completion.

### 4.2.2 Approving / Rejecting the Outline

```bash
# Approve
python supervisor_cli.py approve_outline --project_id <PID>

# Reject with feedback
python supervisor_cli.py reject_outline \
   --project_id <PID> \
   --feedback "I'd like Chapter 2 to merge with Chapter 3 and add a section on ethics."
```

Under the hood the script:

1. Loads the `ProjectData` row.
2. Sets `outline_approved = True | False`.
3. Writes optional feedback to `human_feedback_outline`.
4. Updates `status = IN_PROGRESS`.

### 4.2.3 Approving / Rejecting Chapters

```bash
# Approve current chapter
python supervisor_cli.py approve_chapter --project_id <PID> --chapter_id <CID>

# Reject with feedback
python supervisor_cli.py reject_chapter \
   --project_id <PID> \
   --chapter_id <CID> \
   --feedback "Rewrite the introduction to be more accessible to non-experts."
```

The agent will pick up this feedback on its next run and either mark the chapter `COMPLETED` or enter a **revision loop**.

---

## 4.3 Status Values Cheat-Sheet

| `TaskStatus` Enum | Meaning |
|-------------------|---------|
| `PENDING` | Project created; nothing processed yet. |
| `IN_PROGRESS` | Agent is currently working. |
| `WAITING_FOR_HUMAN_INPUT` | Agent is idle, awaiting supervisor decision. |
| `COMPLETED` | Chapter or project finished and accepted. |
| `FAILED` | Final error state (e.g. 0 outline revisions exhausted). |

---

## 4.4 Tips for Effective Feedback

* **Be Specific:** Point to section numbers or sentence fragments.
* **One Theme at a Time:** Multiple unrelated change-requests increase the odds of hitting the revision-attempt limit.
* **Short & Actionable:** The LLM prompt pipes your feedback verbatim into the revision node.
* **Use the DB Fields:** Long form feedback (>1k words) should be stored in `human_feedback_outline` or `human_feedback` rather than comments on the Markdown file.

---

*Next section → [Setup & Usage](./05_setup_and_usage.md)* 