import os
import re
import json
import logging
from typing import List, Dict, Any, Optional, Tuple, TypedDict, Annotated # Ensure TypedDict & Annotated are here
from dataclasses import asdict
from datetime import datetime

# LangChain and related imports
from langchain_openai import ChatOpenAI
from langchain_community.chat_models import ChatOllama # For local LLM option
from langchain.vectorstores import Chroma
from langchain.embeddings import OpenAIEmbeddings, HuggingFaceEmbeddings

# LangGraph imports
from langgraph.graph import StateGraph, END
# from langgraph.graph.message import add_messages # If using message history in state

# Project-specific imports
from .data_models import ProjectData, BookSource, BookConcept, BookSection, BookOutline, TaskStatus
from .db_utils import load_project, save_project, update_project_task_status
from .components import SourceProcessor, KnowledgeExtractor, EnhancedBookPlanner, ContentWriter, BookCompiler

# Constants for iteration limits
MAX_CHAPTER_REVISIONS = 3
MAX_OUTLINE_REVISIONS = 2 # Allow at least one re-plan based on feedback

class GraphState(TypedDict):
    project_id: str
    project_data_cache: ProjectData 
    current_source_processing_idx: int
    chapter_ids_to_process_queue: List[str]
    current_chapter_id_active: Optional[str]
    current_chapter_draft_cache: Optional[BookSection]
    chapter_revision_attempts_left: int
    outline_revision_attempts_left: int
    supervisor_feedback_content: Optional[str] 
    trigger_outline_replan: bool
    # messages: Annotated[List, add_messages] # Optional: for chat history
    # error_messages: List[str] # Store errors directly in project_data_cache.error_log_json

class BookSynthesizerLangGraphV2:
    def __init__(self, project_id: Optional[str] = None, project_name: Optional[str] = None,
                 vector_store_base_dir: str = "vector_stores_lg_v2",
                 output_base_dir: str = "output_book_lg_v2",
                 use_local_llm: bool = False,
                 embedding_model_name: str = "openai"):

        if not project_id and not project_name:
            raise ValueError("Either project_id or project_name must be provided.")

        self.project_name = project_name
        self.project_id = project_id
        self.logger = logging.getLogger("BookSynthesizerV2.Graph") # Specific logger for graph

        if self.project_id:
            loaded_pd = load_project(self.project_id)
            if loaded_pd:
                self.project_name = loaded_pd.project_name
                self.logger.info(f"Loading existing project: {self.project_name} (ID: {self.project_id})")
            else:
                if not self.project_name:
                    raise ValueError(f"Project ID {self.project_id} not found and no project_name provided.")
                self.logger.warning(f"Project ID {self.project_id} not found. Will create new project named '{self.project_name}'.")
                self.project_id = f"project_{datetime.now().strftime('%Y%m%d%H%M%S')}_{os.urandom(4).hex()}"
        elif self.project_name:
            self.project_id = f"project_{datetime.now().strftime('%Y%m%d%H%M%S')}_{os.urandom(4).hex()}"
            self.logger.info(f"Creating new project: {self.project_name} (ID: {self.project_id})")
        
        # Ensure project_name is set for directory creation
        if not self.project_name: self.project_name = "DefaultProjectName" # Fallback

        project_specific_output_dir = os.path.join(output_base_dir, self.project_name.replace(' ', '_'))
        log_file_name = os.path.join(project_specific_output_dir, f"{self.project_name.replace(' ', '_')}_graph_log.txt")
        os.makedirs(os.path.dirname(log_file_name), exist_ok=True)
        
        # Reconfigure logging to use project-specific log file
        # Remove existing handlers if any, then add new ones.
        for handler in logging.root.handlers[:]:
            logging.root.removeHandler(handler)
        logging.basicConfig(level=logging.INFO,
                            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
                            handlers=[logging.FileHandler(log_file_name), logging.StreamHandler()])

        self.vector_store_base_dir = os.path.join(vector_store_base_dir, self.project_id)
        self.output_dir = project_specific_output_dir # Use the project-specific one
        
        os.makedirs(self.vector_store_base_dir, exist_ok=True)
        # os.makedirs(self.output_dir, exist_ok=True) # Already done for log file

        if use_local_llm:
            self.llm = ChatOllama(model="llama3") # Make sure this model is pulled in Ollama
            self.logger.info("Using local LLM (Ollama with Llama3)")
        else:
            if not os.getenv("OPENAI_API_KEY"): 
                self.logger.error("OPENAI_API_KEY environment variable not set for OpenAI models.")
                raise ValueError("OPENAI_API_KEY must be set for OpenAI models.")
            self.llm = ChatOpenAI(temperature=0.3, model="gpt-4-turbo-preview")
            self.logger.info("Using OpenAI LLM (gpt-4-turbo-preview)")
        
        self.source_processor = SourceProcessor(embedding_model_name=embedding_model_name)
        self.knowledge_extractor = KnowledgeExtractor(llm=self.llm)
        self.book_planner = EnhancedBookPlanner(llm=self.llm)
        self.content_writer = ContentWriter(llm=self.llm)
        self.book_compiler = BookCompiler()
        self.graph_app = self._build_graph()
        self._initial_sources_for_project_id: Dict[str, List[BookSource]] = {} # For staging sources for new projects
        self.logger.info("BookSynthesizerLangGraphV2 initialized.")

    def _get_vector_store_for_source_v2(self, source_id: str, vs_path: str) -> Optional[Chroma]:
        if vs_path and os.path.exists(vs_path):
            try:
                return Chroma(persist_directory=vs_path, embedding_function=self.source_processor.embeddings)
            except Exception as e:
                self.logger.error(f"Failed to load Chroma DB from {vs_path} for source {source_id}: {e}")
                return None
        self.logger.warning(f"Vector store path missing/invalid for source {source_id} at {vs_path}")
        return None
        
    def node_initialize_project(self, state: GraphState) -> GraphState:
        project_id_from_state = state['project_id']
        self.logger.info(f"NODE: Initialize Project (ID: {project_id_from_state})")
        
        loaded_pd = load_project(project_id_from_state)
        if loaded_pd:
            state['project_data_cache'] = loaded_pd
            self.logger.info(f"Loaded existing project '{loaded_pd.project_name}'. Status: {loaded_pd.status}")
        else:
            new_pd = ProjectData(id=project_id_from_state, project_name=self.project_name, status=TaskStatus.PENDING.value)
            initial_sources = self._initial_sources_for_project_id.get(project_id_from_state, [])
            new_pd.sources_json = json.dumps([asdict(s) for s in initial_sources])
            save_project(new_pd)
            state['project_data_cache'] = new_pd
            self.logger.info(f"Initialized new project '{self.project_name}' with ID {project_id_from_state}.")
        
        state['current_source_processing_idx'] = 0
        state['chapter_ids_to_process_queue'] = []
        if state['project_data_cache'].book_outline_json:
            try:
                outline = BookOutline(**json.loads(state['project_data_cache'].book_outline_json))
                state['chapter_ids_to_process_queue'] = [
                    s.id for s in outline.sections if s.section_type == "chapter" and 
                    (s.human_approved is not True or s.status != TaskStatus.COMPLETED.value)
                ]
            except (json.JSONDecodeError, TypeError) as e: # Added TypeError for robustness
                self.logger.error(f"Failed to parse existing book_outline_json: {e}. Resetting chapter queue.")
                state['project_data_cache'].book_outline_json = None
                save_project(state['project_data_cache'])

        state['current_chapter_id_active'] = None
        state['trigger_outline_replan'] = False if state['project_data_cache'].book_outline_json else True
        state['outline_revision_attempts_left'] = MAX_OUTLINE_REVISIONS
        update_project_task_status(project_id_from_state, TaskStatus.IN_PROGRESS, "Project processing initialized.", "Initialization")
        state['project_data_cache'].current_task_name = "Project Initialized"
        return state

    def node_process_one_source(self, state: GraphState) -> GraphState:
        idx = state['current_source_processing_idx']
        project_data = state['project_data_cache']
        sources_list_of_dicts = json.loads(project_data.sources_json)

        if idx >= len(sources_list_of_dicts):
            self.logger.info("All sources from project_data processed or no new sources to process.")
            return state

        source_dict = sources_list_of_dicts[idx]
        source_obj = BookSource(**source_dict)

        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Processing source: {source_obj.title}", f"Source Processing {idx+1}")
        self.logger.info(f"NODE: Processing Source {idx + 1}/{len(sources_list_of_dicts)}: {source_obj.title} (Path: {source_obj.path})")
        
        if not source_obj.processed:
            try:
                # Ensure path is absolute or correctly relative
                abs_source_path = os.path.abspath(source_obj.path)
                if not os.path.exists(abs_source_path):
                    self.logger.error(f"Source file not found: {abs_source_path} for source {source_obj.title}")
                    raise FileNotFoundError(f"Source file {abs_source_path} not found.")
                
                source_obj.path = abs_source_path # Use absolute path for processing
                processed_source_obj, _ = self.source_processor.process_source(source_obj, self.vector_store_base_dir)
                sources_list_of_dicts[idx] = asdict(processed_source_obj)
                
                vs_path = os.path.join(self.vector_store_base_dir, source_obj.id)
                current_vs_paths = json.loads(project_data.vector_stores_paths_json)
                current_vs_paths[source_obj.id] = vs_path
                project_data.vector_stores_paths_json = json.dumps(current_vs_paths)
                self.logger.info(f"Source processed: {source_obj.title}")
            except Exception as e:
                self.logger.error(f"Error processing source {source_obj.title}: {e}", exc_info=True)
                error_log_list = json.loads(project_data.error_log_json)
                error_log_list.append(f"Err Src {source_obj.title}: {str(e)}")
                project_data.error_log_json = json.dumps(error_log_list)
                # Mark source as failed to prevent reprocessing unless explicitly reset
                source_obj.processed = True # Mark as processed to avoid loop, but it failed
                sources_list_of_dicts[idx] = asdict(source_obj) 
        else:
            self.logger.info(f"Source {source_obj.title} already processed.")

        project_data.sources_json = json.dumps(sources_list_of_dicts)
        state['current_source_processing_idx'] = idx + 1
        save_project(project_data)
        return state

    def node_extract_knowledge(self, state: GraphState) -> GraphState:
        project_data = state['project_data_cache']
        self.logger.info("NODE: Extracting Knowledge (V2)")
        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, "Extracting knowledge.", "Knowledge Extraction")

        all_extracted_concepts_obj: Dict[str, BookConcept] = {}
        if project_data.extracted_concepts_json and project_data.extracted_concepts_json != "{}":
            try:
                concepts_dict_of_dicts = json.loads(project_data.extracted_concepts_json)
                for name, c_dict in concepts_dict_of_dicts.items():
                    all_extracted_concepts_obj[name] = BookConcept(**c_dict)
            except (json.JSONDecodeError, TypeError) as e:
                self.logger.error(f"Failed to parse existing extracted_concepts_json: {e}")
        
        sources_list_obj = [BookSource(**s_dict) for s_dict in json.loads(project_data.sources_json)]
        vs_paths_dict = json.loads(project_data.vector_stores_paths_json)

        new_concepts_found_this_run = False
        for source_obj in sources_list_obj:
            if source_obj.processed and source_obj.id in vs_paths_dict:
                is_source_represented = any(source_obj.title in concept.source_books for concept in all_extracted_concepts_obj.values())
                if is_source_represented and not state.get('force_reextract_knowledge', False):
                    self.logger.debug(f"Concepts for {source_obj.title} seem represented. Skipping unless forced.")
                    continue

                self.logger.info(f"Extracting concepts from: {source_obj.title}")
                vector_store = self._get_vector_store_for_source_v2(source_obj.id, vs_paths_dict[source_obj.id])
                if vector_store:
                    newly_extracted_from_source = self.knowledge_extractor.extract_concepts_from_source(vector_store, source_obj)
                    if newly_extracted_from_source: new_concepts_found_this_run = True
                    for name, concept_obj_new in newly_extracted_from_source.items():
                        if name in all_extracted_concepts_obj:
                            existing = all_extracted_concepts_obj[name]
                            if source_obj.title not in existing.source_books: existing.source_books.append(source_obj.title)
                            if concept_obj_new.importance > existing.importance: existing.importance = concept_obj_new.importance
                        else:
                            all_extracted_concepts_obj[name] = concept_obj_new
        
        if new_concepts_found_this_run or not all_extracted_concepts_obj: 
            self.logger.info(f"Enriching {len(all_extracted_concepts_obj)} concepts...")
            all_extracted_concepts_obj = self.knowledge_extractor.enrich_concepts(all_extracted_concepts_obj)
        else:
            self.logger.info("No new concepts found this run or concepts already exist, skipping enrichment.")

        project_data.extracted_concepts_json = json.dumps({name: asdict(c) for name, c in all_extracted_concepts_obj.items()})
        save_project(project_data)
        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Knowledge extraction complete ({len(all_extracted_concepts_obj)} concepts).", "Knowledge Extracted")
        return state

    def node_develop_or_refine_outline(self, state: GraphState) -> GraphState:
        project_data = state['project_data_cache']
        self.logger.info("NODE: Develop or Refine Outline (V2)")
        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, "Developing/Refining Book Outline.", "Outline Planning")

        all_concepts_obj = {name: BookConcept(**c_dict) for name, c_dict in json.loads(project_data.extracted_concepts_json).items()}
        sources_obj = [BookSource(**s_dict) for s_dict in json.loads(project_data.sources_json)]
        
        current_outline_obj = None
        if project_data.book_outline_json:
            try: current_outline_obj = BookOutline(**json.loads(project_data.book_outline_json))
            except (json.JSONDecodeError, TypeError) as e: self.logger.error(f"Could not parse existing outline: {e}")

        if state['trigger_outline_replan'] or not current_outline_obj:
            self.logger.info("Generating new comprehensive book concept and outline.")
            # Incorporate human_feedback_outline if available for replanning
            feedback_for_replan = project_data.human_feedback_outline if project_data.human_feedback_outline else "No specific feedback for this replan."
            self.logger.info(f"Replanning outline with feedback: {feedback_for_replan}")
            
            # This is where the planner should ideally take the feedback into account.
            # The current EnhancedBookPlanner prompts might not explicitly use a feedback field.
            # This might require adding a feedback parameter to its methods and prompts.
            comp_concept_dict = self.book_planner.develop_comprehensive_book_concept(sources_obj, all_concepts_obj) # Add feedback here
            
            if "Error" in comp_concept_dict.get("title", "") or not comp_concept_dict.get("title"):
                project_data.status = TaskStatus.FAILED.value; project_data.status_message = "Failed to develop book concept."
                project_data.error_log_json = json.dumps(json.loads(project_data.error_log_json) + [f"Concept gen failed: {comp_concept_dict.get('description')}"])
                save_project(project_data); return state

            new_outline_obj = self.book_planner.generate_comprehensive_outline(comp_concept_dict, all_concepts_obj) # Add feedback here
            
            if "Error" in new_outline_obj.title or not new_outline_obj.sections:
                project_data.status = TaskStatus.FAILED.value; project_data.status_message = "Failed to generate outline."
                project_data.error_log_json = json.dumps(json.loads(project_data.error_log_json) + [f"Outline gen failed: {new_outline_obj.description}"])
                save_project(project_data); return state

            project_data.book_outline_json = json.dumps(asdict(new_outline_obj))
            project_data.outline_approved = None 
            project_data.human_feedback_outline = None # Clear old feedback after replan
            state['outline_revision_attempts_left'] = MAX_OUTLINE_REVISIONS 
            state['trigger_outline_replan'] = False 
            state['chapter_ids_to_process_queue'] = [s.id for s in new_outline_obj.sections if s.section_type == "chapter"]
            self.logger.info(f"New outline for '{new_outline_obj.title}' has {len(new_outline_obj.sections)} sections.")
        else:
            self.logger.info("Outline exists and no re-plan triggered. Proceeding to approval check.")
            if project_data.outline_approved is False and project_data.human_feedback_outline:
                 self.logger.info(f"Outline previously rejected. Feedback: '{project_data.human_feedback_outline}'. Will re-request approval or fail if attempts exhausted.")

        save_project(project_data)
        return state

    def node_request_outline_approval(self, state: GraphState) -> GraphState:
        project_data = state['project_data_cache']
        self.logger.info("NODE: Requesting Human Approval for Outline (V2)")
        
        if project_data.outline_approved is True:
            self.logger.info("Outline already approved by human. Skipping request.")
            return state
        if state['outline_revision_attempts_left'] <= 0 and project_data.outline_approved is False:
            self.logger.warning("No outline revision attempts left, and outline was rejected. Cannot request approval again.")
            # This state should ideally be caught by a conditional edge to prevent looping here.
            return state

        update_project_task_status(state['project_id'], TaskStatus.WAITING_FOR_HUMAN_INPUT,
                              "Outline ready for review. Please use supervisor CLI.", "Outline Approval Pending")
        outline_title = "N/A"
        if project_data.book_outline_json: 
            try: outline_title = json.loads(project_data.book_outline_json)['title']
            except: pass
        self.logger.info(f"--- HUMAN INTERVENTION REQUIRED for Project {state['project_id']} ---")
        self.logger.info(f"Task: Outline Approval for book '{outline_title}'. Check DB or use Supervisor CLI.")
        return state

    def node_process_human_outline_feedback(self, state: GraphState) -> GraphState:
        # This node now primarily ensures the latest project_data is in the cache for the conditional edge.
        # The supervisor CLI updates the DB directly.
        # For this example, we assume the state re-evaluation at the start of a stream invocation is sufficient or
        # the graph is short-lived enough that the supervisor acts between runs.
        # A more robust implementation might use `load_project` here if the graph can be paused for extended human input.
        
        # Re-load project_data from DB to get latest human feedback
        current_db_pd = load_project(state['project_id'])
        if current_db_pd:
            state['project_data_cache'] = current_db_pd
        else:
            self.logger.error(f"Failed to reload project data for {state['project_id']} in node_process_human_outline_feedback.")
            # Potentially add error to error_log_json and transition to an error state.
            return state # Return current state, conditional edge might then fail or loop.

        project_data = state['project_data_cache']
        self.logger.info("NODE: Processing Human Outline Feedback (V2)")

        if project_data.outline_approved is False and project_data.human_feedback_outline:
            self.logger.info(f"Outline was rejected. Feedback: '{project_data.human_feedback_outline}'")
            if state['outline_revision_attempts_left'] > 0:
                state['trigger_outline_replan'] = True 
                state['outline_revision_attempts_left'] -=1 # Decrement here, as replan will be triggered
                update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, "Incorporating supervisor feedback on outline.", "Outline Revision")
                self.logger.info(f"Outline revision attempts left: {state['outline_revision_attempts_left']}")
            else:
                self.logger.warning("Outline rejected, but no revision attempts left. Will proceed or fail based on graph logic.")
        elif project_data.outline_approved is True:
            self.logger.info("Outline approved by supervisor.")
            update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, "Outline approved. Proceeding to chapter generation.", "Outline Approved")
            state['trigger_outline_replan'] = False 
        else: 
            self.logger.info("No definitive human approval/rejection recorded yet for outline. Will re-request via graph flow.")
        return state
        
    def node_select_next_chapter(self, state: GraphState) -> GraphState:
        project_data = state['project_data_cache']
        self.logger.info("NODE: Selecting Next Chapter (V2)")

        if not project_data.book_outline_json:
            self.logger.error("Cannot select chapter, book outline JSON is missing.")
            state['current_chapter_id_active'] = None; return state
        try:
            current_outline_obj = BookOutline(**json.loads(project_data.book_outline_json))
        except (json.JSONDecodeError, TypeError) as e:
            self.logger.error(f"Error parsing outline in select_next_chapter: {e}")
            state['current_chapter_id_active'] = None; return state
        
        chapters_to_process_this_run = []
        for section_obj_from_outline in current_outline_obj.sections:
            if section_obj_from_outline.section_type == "chapter":
                is_truly_completed = section_obj_from_outline.status == TaskStatus.COMPLETED.value and section_obj_from_outline.human_approved is True
                if not is_truly_completed:
                    chapters_to_process_this_run.append(section_obj_from_outline.id)
        
        state['chapter_ids_to_process_queue'] = chapters_to_process_this_run
        self.logger.info(f"Chapter queue for this run: {len(chapters_to_process_this_run)} chapters pending/requiring work.")

        if state['chapter_ids_to_process_queue']:
            next_chapter_id = state['chapter_ids_to_process_queue'].pop(0)
            state['current_chapter_id_active'] = next_chapter_id
            chapter_to_write_obj = next((s for s in current_outline_obj.sections if s.id == next_chapter_id), None)
            
            if chapter_to_write_obj:
                state['current_chapter_draft_cache'] = chapter_to_write_obj 
                task_msg = f"Selected chapter for processing: {chapter_to_write_obj.title}"
                update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, task_msg, f"Chapter Selected: {chapter_to_write_obj.title}")
                state['chapter_revision_attempts_left'] = MAX_CHAPTER_REVISIONS 
                state['supervisor_feedback_content'] = chapter_to_write_obj.human_feedback 
                self.logger.info(task_msg)
            else:
                self.logger.error(f"Chapter ID {next_chapter_id} from queue not found in current outline.")
                # error_log_list = json.loads(project_data.error_log_json); error_log_list.append(f"Ch ID {next_chapter_id} not found"); project_data.error_log_json = json.dumps(error_log_list); save_project(project_data)
                state['current_chapter_id_active'] = None 
        else:
            self.logger.info("No more chapters in queue to process for this run.")
            state['current_chapter_id_active'] = None
            update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, "All chapters processed for now. Moving to final book review or waiting for more feedback.", "All Chapters Processed Iteration")
        return state

    def node_plan_chapter_content(self, state: GraphState) -> GraphState: 
        project_data = state['project_data_cache']
        active_chapter_draft = state['current_chapter_draft_cache']
        if not active_chapter_draft: self.logger.warning("NODE: Plan Chapter - No active chapter draft."); return state
        
        # Only plan if content is empty or seems to be a plan already, or if specific feedback requests replanning.
        # The current logic assumes feedback is for writing, not planning, so we only check if content is missing/plan-like.
        needs_planning = not active_chapter_draft.content or (isinstance(active_chapter_draft.content, str) and active_chapter_draft.content.strip().startswith('['))
        if not needs_planning: self.logger.info(f"Chapter '{active_chapter_draft.title}' already has draft content or non-plan. Skipping planning."); return state

        self.logger.info(f"NODE: Planning Content for Chapter: {active_chapter_draft.title}")
        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Planning content for: {active_chapter_draft.title}", f"Chapter Planning: {active_chapter_draft.title}")
        all_concepts_obj = {name: BookConcept(**c_dict) for name, c_dict in json.loads(project_data.extracted_concepts_json).items()}
        vs_paths = json.loads(project_data.vector_stores_paths_json)
        relevant_passages = []
        query = active_chapter_draft.title + " " + " ".join(active_chapter_draft.concepts[:3])
        for source_id, vs_path_str in vs_paths.items():
            vector_store = self._get_vector_store_for_source_v2(source_id, vs_path_str)
            if vector_store: relevant_passages.extend(vector_store.similarity_search(query, k=2))
        
        planned_chapter_obj = self.book_planner.plan_section_content(active_chapter_draft, all_concepts_obj, relevant_passages)
        state['current_chapter_draft_cache'] = planned_chapter_obj
        return state

    def node_write_chapter_draft(self, state: GraphState) -> GraphState: 
        project_data = state['project_data_cache']
        active_chapter_draft = state['current_chapter_draft_cache']
        if not active_chapter_draft: self.logger.warning("NODE: Write Chapter - No active chapter draft."); return state
        
        # Check if content is a plan (JSON string starting with '[') or already text.
        # Write only if it's a plan or if specific feedback requires rewrite (handled by revise node).
        is_plan = active_chapter_draft.content and isinstance(active_chapter_draft.content, str) and active_chapter_draft.content.strip().startswith('[')
        # If content is not a plan, and no specific feedback for rewrite, assume it's an existing draft to be reviewed/revised.
        if not is_plan and not (active_chapter_draft.human_approved is False and active_chapter_draft.human_feedback):
            self.logger.info(f"Chapter '{active_chapter_draft.title}' content is not a plan or doesn't require rewrite based on feedback. Passing to review/revise.")
            return state

        self.logger.info(f"NODE: Writing Draft for Chapter: {active_chapter_draft.title}")
        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Writing draft for: {active_chapter_draft.title}", f"Chapter Writing: {active_chapter_draft.title}")
        outline_obj = BookOutline(**json.loads(project_data.book_outline_json))
        concepts_obj_dict = {name: BookConcept(**c_dict) for name, c_dict in json.loads(project_data.extracted_concepts_json).items()}
        written_chapter_obj = self.content_writer.write_section_content(active_chapter_draft, outline_obj, concepts_obj_dict)
        state['current_chapter_draft_cache'] = written_chapter_obj
        return state

    def node_request_chapter_approval(self, state: GraphState) -> GraphState: 
        active_chapter_draft = state['current_chapter_draft_cache']
        if not active_chapter_draft: self.logger.warning("NODE: Request Chapter Approval - No active chapter."); return state
        if active_chapter_draft.human_approved is True: self.logger.info(f"Chapter '{active_chapter_draft.title}' already approved."); return state
        if state['chapter_revision_attempts_left'] <= 0 and active_chapter_draft.human_approved is False:
            self.logger.warning(f"No revision attempts left for rejected chapter '{active_chapter_draft.title}'. Cannot request approval again.")
            return state # Should be caught by conditional edge

        update_project_task_status(state['project_id'], TaskStatus.WAITING_FOR_HUMAN_INPUT,
                              f"Chapter '{active_chapter_draft.title}' ready for review.", f"Chapter Approval Pending: {active_chapter_draft.title}")
        self.logger.info(f"--- HUMAN INTERVENTION REQUIRED for Project {state['project_id']} ---")
        self.logger.info(f"Chapter Review: '{active_chapter_draft.title}' (ID: {active_chapter_draft.id}). Use Supervisor CLI.")
        return state

    def node_process_human_chapter_feedback(self, state: GraphState) -> GraphState: 
        # Reload project data to get the latest human feedback for the specific chapter.
        current_db_pd = load_project(state['project_id'])
        if not current_db_pd or not current_db_pd.book_outline_json:
            self.logger.error(f"Failed to reload project data or outline for {state['project_id']} in chapter feedback processing.")
            return state 
        state['project_data_cache'] = current_db_pd
        project_data = current_db_pd

        active_chapter_id = state['current_chapter_id_active'] # Use ID from state to find chapter
        if not active_chapter_id:
            self.logger.warning("NODE: Process Chapter Feedback - No active chapter ID in state.")
            return state

        outline_obj = BookOutline(**json.loads(project_data.book_outline_json))
        chapter_in_outline = next((s for s in outline_obj.sections if s.id == active_chapter_id), None)

        if not chapter_in_outline:
            self.logger.error(f"Chapter ID {active_chapter_id} not found in reloaded outline.")
            return state
        
        # Update the cached draft with the latest from DB (which human updated)
        state['current_chapter_draft_cache'] = chapter_in_outline
        active_chapter_draft = chapter_in_outline # Use this for checks now
        state['supervisor_feedback_content'] = active_chapter_draft.human_feedback # Update feedback in state

        self.logger.info(f"NODE: Processing Human Feedback for Chapter: {active_chapter_draft.title}")
        if active_chapter_draft.human_approved is False and active_chapter_draft.human_feedback:
            self.logger.info(f"Chapter '{active_chapter_draft.title}' rejected. Feedback: '{active_chapter_draft.human_feedback}'")
            if state['chapter_revision_attempts_left'] > 0:
                update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Revising chapter '{active_chapter_draft.title}'.", f"Chapter Revision: {active_chapter_draft.title}")
            else:
                update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Chapter '{active_chapter_draft.title}' rejected, no attempts left.", f"Finalizing (Rejected): {active_chapter_draft.title}")
        elif active_chapter_draft.human_approved is True:
            self.logger.info(f"Chapter '{active_chapter_draft.title}' approved.")
            update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Chapter '{active_chapter_draft.title}' approved.", f"Chapter Approved: {active_chapter_draft.title}")
        else:
            self.logger.info(f"No definitive human action for chapter '{active_chapter_draft.title}'. Will re-request.")
        return state

    def node_revise_chapter_draft(self, state: GraphState) -> GraphState: 
        active_chapter_draft = state['current_chapter_draft_cache']
        supervisor_feedback = state['supervisor_feedback_content']
        if not active_chapter_draft or not supervisor_feedback:
            self.logger.warning(f"NODE: Revise Chapter - Missing draft or feedback for {active_chapter_draft.title if active_chapter_draft else 'Unknown'}. Skipping.")
            return state
        
        self.logger.info(f"NODE: Revising Chapter: {active_chapter_draft.title} based on feedback.")
        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Revising chapter: {active_chapter_draft.title}", f"Chapter Revision: {active_chapter_draft.title}")
        revised_chapter_obj = self.content_writer.revise_section_content(active_chapter_draft, supervisor_feedback)
        state['current_chapter_draft_cache'] = revised_chapter_obj
        state['chapter_revision_attempts_left'] -= 1
        self.logger.info(f"Revised chapter: {revised_chapter_obj.title}. Attempts left: {state['chapter_revision_attempts_left']}")
        return state
        
    def node_finalize_chapter(self, state: GraphState) -> GraphState: 
        project_data = state['project_data_cache']
        final_chapter_to_commit = state['current_chapter_draft_cache']
        if not final_chapter_to_commit: self.logger.error("NODE: Finalize Chapter - No draft to finalize."); return state

        self.logger.info(f"NODE: Finalizing Chapter: {final_chapter_to_commit.title}")
        outline_obj = BookOutline(**json.loads(project_data.book_outline_json))
        updated_in_outline = False
        for i, section_in_outline in enumerate(outline_obj.sections):
            if section_in_outline.id == final_chapter_to_commit.id:
                final_chapter_to_commit.status = TaskStatus.COMPLETED.value if final_chapter_to_commit.human_approved else TaskStatus.FAILED.value
                outline_obj.sections[i] = final_chapter_to_commit
                updated_in_outline = True
                break
        
        if updated_in_outline:
            project_data.book_outline_json = json.dumps(asdict(outline_obj))
            save_project(project_data)
            update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, f"Chapter '{final_chapter_to_commit.title}' finalized.", f"Chapter Finalized: {final_chapter_to_commit.title}")
        else:
            self.logger.error(f"Failed to find chapter {final_chapter_to_commit.id} in outline during finalization.")
        
        state['current_chapter_id_active'] = None 
        state['current_chapter_draft_cache'] = None
        return state

    def node_final_book_review_and_compile(self, state: GraphState) -> GraphState: 
        project_data = state['project_data_cache']
        self.logger.info("NODE: Final Book Review and Compile (V2)")
        update_project_task_status(state['project_id'], TaskStatus.IN_PROGRESS, "Compiling final book.", "Final Compilation")
        if not project_data.book_outline_json: self.logger.error("Cannot compile, outline JSON missing."); project_data.status = TaskStatus.FAILED.value; project_data.status_message = "Compilation failed: Missing outline."; save_project(project_data); return state
        
        try:
            book_outline_obj_final = BookOutline(**json.loads(project_data.book_outline_json))
            all_chapters_approved_and_done = all(
                s.human_approved and s.status == TaskStatus.COMPLETED.value 
                for s in book_outline_obj_final.sections if s.section_type == "chapter"
            )
            if not all_chapters_approved_and_done: self.logger.warning("Not all chapters fully approved/completed. Compiling current state.")

            compiled_book_toc_path = self.book_compiler.compile_book(book_outline_obj_final, self.output_dir)
            update_project_task_status(state['project_id'], TaskStatus.COMPLETED, f"Book compilation finished. ToC: {compiled_book_toc_path}", "Compilation Complete")
            self.logger.info(f"Book compiled. ToC: {compiled_book_toc_path}")
        except Exception as e:
            self.logger.error(f"Error compiling book: {e}", exc_info=True)
            update_project_task_status(state['project_id'], TaskStatus.FAILED, f"Compilation failed: {str(e)}", "Compilation Error")
        return state

    def condition_should_process_more_sources_v2(self, state: GraphState) -> str:
        project_data = state['project_data_cache']
        sources_list = json.loads(project_data.sources_json)
        if state['current_source_processing_idx'] < len(sources_list):
            return "process_one_source"
        self.logger.info("All project sources processed according to DB. Moving to knowledge extraction.")
        return "extract_knowledge"

    def condition_is_outline_approved_and_ready_for_chapters(self, state: GraphState) -> str:
        project_data = state['project_data_cache']
        if project_data.outline_approved is True:
            self.logger.info("COND V2: Outline approved. Proceeding to chapter selection.")
            return "select_next_chapter"
        if state['outline_revision_attempts_left'] > 0:
            self.logger.info("COND V2: Outline not approved or pending. Will try to refine/re-request approval.")
            return "develop_or_refine_outline"
        else:
            self.logger.warning("COND V2: Outline not approved, no revision attempts left. Forcing chapter selection.")
            return "select_next_chapter"

    def condition_chapter_requires_action(self, state: GraphState) -> str:
        chapter_draft = state['current_chapter_draft_cache']
        if not chapter_draft: return "all_chapters_processed_or_error_state" # Should go to a general end/error check

        if chapter_draft.human_approved is True:
            return "finalize_chapter"
        if chapter_draft.human_approved is False: # Rejected
            return "revise_chapter_draft" if state['chapter_revision_attempts_left'] > 0 and chapter_draft.human_feedback else "finalize_chapter"
        return "request_chapter_approval" # Pending

    def condition_are_all_chapters_processed_v2(self, state: GraphState) -> str:
        # This condition is checked AFTER a chapter is finalized.
        # If current_chapter_id_active was just finalized and cleared, and queue is empty, we are done.
        if not state['chapter_ids_to_process_queue'] and not state['current_chapter_id_active']:
            self.logger.info("COND V2: All chapters processed (queue empty, no active chapter).")
            return "final_book_review_and_compile"
        self.logger.info("COND V2: More chapters to process (either in queue or one was just active).")
        return "select_next_chapter"

    def _build_graph(self) -> StateGraph:
        self.logger.info("Building LangGraph state machine (V2)...")
        graph = StateGraph(GraphState)
        graph.add_node("initialize_project", self.node_initialize_project)
        graph.add_node("process_one_source", self.node_process_one_source)
        graph.add_node("extract_knowledge", self.node_extract_knowledge)
        graph.add_node("develop_or_refine_outline", self.node_develop_or_refine_outline)
        graph.add_node("request_outline_approval", self.node_request_outline_approval)
        graph.add_node("process_human_outline_feedback", self.node_process_human_outline_feedback)
        graph.add_node("select_next_chapter", self.node_select_next_chapter)
        graph.add_node("plan_chapter_content", self.node_plan_chapter_content)
        graph.add_node("write_chapter_draft", self.node_write_chapter_draft)
        graph.add_node("request_chapter_approval", self.node_request_chapter_approval)
        graph.add_node("process_human_chapter_feedback", self.node_process_human_chapter_feedback)
        graph.add_node("revise_chapter_draft", self.node_revise_chapter_draft)
        graph.add_node("finalize_chapter", self.node_finalize_chapter)
        graph.add_node("final_book_review_and_compile", self.node_final_book_review_and_compile)
        
        graph.set_entry_point("initialize_project")
        graph.add_edge("initialize_project", "process_one_source")
        graph.add_conditional_edges("process_one_source", self.condition_should_process_more_sources_v2)
        graph.add_edge("extract_knowledge", "develop_or_refine_outline")
        graph.add_edge("develop_or_refine_outline", "request_outline_approval")
        graph.add_edge("request_outline_approval", "process_human_outline_feedback")
        graph.add_conditional_edges("process_human_outline_feedback", self.condition_is_outline_approved_and_ready_for_chapters)
        
        graph.add_edge("select_next_chapter", "plan_chapter_content")
        graph.add_edge("plan_chapter_content", "write_chapter_draft")
        graph.add_edge("write_chapter_draft", "request_chapter_approval") # Always request approval after first draft
        graph.add_edge("request_chapter_approval", "process_human_chapter_feedback")
        graph.add_conditional_edges("process_human_chapter_feedback", self.condition_chapter_requires_action)
        graph.add_edge("revise_chapter_draft", "request_chapter_approval") # After revision, re-request approval
        graph.add_conditional_edges("finalize_chapter", self.condition_are_all_chapters_processed_v2)

        graph.add_node("all_chapters_processed_or_error_state", lambda state: state) # Dummy node for error/end path from condition
        graph.add_edge("all_chapters_processed_or_error_state", "final_book_review_and_compile") # Or an error handling node

        graph.add_edge("final_book_review_and_compile", END)
        self.logger.info("LangGraph V2 compiled.")
        return graph.compile()

    def stage_initial_sources(self, project_id: str, sources_paths: List[str]):
        """Call this BEFORE run if it's a new project with sources from CLI."""
        self._initial_sources_for_project_id[project_id] = [
            self.source_processor.add_source(p) for p in sources_paths
        ]
        self.logger.info(f"Staged {len(sources_paths)} initial sources for project ID {project_id}.")

    def run(self):
        self.logger.info(f"Starting V2 book synthesis run for project ID: {self.project_id}")
        initial_graph_state: GraphState = {
            "project_id": self.project_id,
            "project_data_cache": None, # Will be loaded by initialize_project node
            "current_source_processing_idx": 0,
            "chapter_ids_to_process_queue": [],
            "current_chapter_id_active": None,
            "current_chapter_draft_cache": None,
            "chapter_revision_attempts_left": MAX_CHAPTER_REVISIONS,
            "outline_revision_attempts_left": MAX_OUTLINE_REVISIONS,
            "supervisor_feedback_content": None,
            "trigger_outline_replan": False,
        }
        final_graph_output_state = None
        try:
            for event_chunk in self.graph_app.stream(initial_graph_state, {"recursion_limit": 250}):
                for node_name, output_state_value in event_chunk.items():
                    self.logger.info(f"--- Finished Node (V2): {node_name} ---")
                    if output_state_value and isinstance(output_state_value, dict) and 'project_data_cache' in output_state_value:
                        pd_cache = output_state_value['project_data_cache']
                        if pd_cache: 
                             self.logger.info(f"    Proj: {pd_cache.project_name}, Status: {pd_cache.status} - {pd_cache.status_message}, Task: {pd_cache.current_task_name}")
                    final_graph_output_state = output_state_value
        except Exception as e:
            self.logger.error(f"CRITICAL ERROR during graph exec for project {self.project_id}: {e}", exc_info=True)
            update_project_task_status(self.project_id, TaskStatus.FAILED, f"Graph execution error: {str(e)[:500]}", "Critical Graph Error")

        self.logger.info(f"Book synthesis V2 run completed for project {self.project_id}.")
        final_project_data = load_project(self.project_id)
        if final_project_data and final_project_data.status == TaskStatus.COMPLETED.value:
             self.logger.info(f"Final book for project {self.project_id} compiled. Status: {final_project_data.status_message}")
             return self.project_id
        elif final_project_data:
             self.logger.error(f"Book synthesis V2 for project {self.project_id} ended with status: {final_project_data.status} - {final_project_data.status_message}")
        else:
            self.logger.error(f"Could not load final project data for {self.project_id} after run.")
        return None 