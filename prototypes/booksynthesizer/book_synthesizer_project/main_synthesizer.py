import os
import argparse
import logging # Import logging here for initial setup if needed
from pathlib import Path

# Project-specific imports
from .synthesizer_graph import BookSynthesizerLangGraphV2 # Use V2
from .data_models import BookSource # For creating source objects if needed by main
from .db_utils import DB_NAME, init_db # To initialize DB at startup

# It's good practice to configure logging once at the application entry point,
# though BookSynthesizerLangGraphV2 also reconfigures it for its project-specific file.
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("MainSynthesizer")

def main():
    """Main execution function for the Book Synthesizer V2 CLI."""
    init_db() # Initialize the database ensure tables are created
    
    parser = argparse.ArgumentParser(description="AI Book Synthesizer (LangGraph V2 - DB & Human Loop)")
    parser.add_argument("--project_name", type=str, help="Name of the book project (used if --project_id is not provided or for a new project). Also used for output folder naming.")
    parser.add_argument("--project_id", type=str, help="ID of an existing project to load and resume.")
    parser.add_argument("--source_folder", type=str, help="Path to a folder containing source book files (PDF, MD, TXT, EPUB).")
    parser.add_argument("--sources", type=str, nargs="+", help="Specific paths to source book files.")
    parser.add_argument("--output_dir", type=str, default="output_book_lg_v2", help="Base directory for outputs (project-specific subfolder will be created). Example: ./output_book_lg_v2")
    parser.add_argument("--vector_store_dir", type=str, default="vector_stores_lg_v2", help="Base directory for vector stores (project-specific subfolder will be created). Example: ./vector_stores_lg_v2")
    parser.add_argument("--use_local_llm", action="store_true", help="Use local LLM (Ollama with Llama3 by default). Ensure Ollama is running.")
    parser.add_argument("--embedding_model", type=str, default="openai", help="Embedding model to use: 'openai' or a HuggingFace model name (e.g., 'all-MiniLM-L6-v2').")
    # --load_state from previous version is now handled by --project_id
    
    args = parser.parse_args()

    if not args.project_id and not args.project_name:
        print("Error: Must provide --project_id (to load an existing project) or --project_name (to create a new one or load by name if it exists).")
        logger.error("Missing project_id or project_name.")
        return

    # Initialize the synthesizer. It will handle loading or creating the project based on ID/Name.
    synthesizer = BookSynthesizerLangGraphV2(
        project_id=args.project_id,
        project_name=args.project_name,
        vector_store_base_dir=args.vector_store_dir,
        output_base_dir=args.output_dir,
        use_local_llm=args.use_local_llm,
        embedding_model_name=args.embedding_model
    )

    initial_sources_to_process_paths = []
    if args.source_folder:
        if os.path.isdir(args.source_folder):
            logger.info(f"Scanning source folder: {args.source_folder}")
            for fname in os.listdir(args.source_folder):
                fpath = os.path.join(args.source_folder, fname)
                # Check if file and has a supported extension (using SourceProcessor's known formats)
                if os.path.isfile(fpath) and Path(fpath).suffix.lower().replace('.', '') in synthesizer.source_processor.format_loaders:
                    initial_sources_to_process_paths.append(os.path.abspath(fpath))
                else:
                    logger.debug(f"Skipping non-file or unsupported file in source folder: {fpath}")
        else:
            logger.warning(f"Provided source_folder is not a valid directory: {args.source_folder}")
            
    if args.sources:
        for s_path in args.sources:
            abs_path = os.path.abspath(s_path)
            if os.path.isfile(abs_path):
                initial_sources_to_process_paths.append(abs_path)
            else:
                logger.warning(f"Provided source file not found: {s_path} (abs: {abs_path})")
    
    # Deduplicate and sort paths, just for consistency
    initial_sources_to_process_paths = sorted(list(set(initial_sources_to_process_paths)))
    
    if initial_sources_to_process_paths:
         logger.info(f"Found {len(initial_sources_to_process_paths)} source files to potentially add/process for project ID {synthesizer.project_id}.")
         # Stage these sources. The synthesizer will add them to ProjectData if they are new.
         synthesizer.stage_initial_sources(synthesizer.project_id, initial_sources_to_process_paths)
    else:
        logger.info(f"No new source files provided via CLI for project {synthesizer.project_id}. Will process existing sources if any.")

    # Run the book synthesis process using the determined project_id
    project_id_of_run = synthesizer.run()

    if project_id_of_run:
        print(f"\n✅ Book synthesis process for project ID '{project_id_of_run}' concluded.")
        print(f"   Project Name: {synthesizer.project_name}")
        print(f"   Use a Supervisor CLI/Tool to check status, review outputs, and provide feedback via the database ({os.path.abspath(DB_NAME)}).")
        print(f"   Logs and outputs in project-specific subdirectories of: {os.path.abspath(args.output_dir)}")
        print(f"   Vector stores in project-specific subdirectories of: {os.path.abspath(args.vector_store_dir)}")
    else:
        print(f"\n❌ Book synthesis process for project '{args.project_name or args.project_id}' encountered issues or did not complete as expected.")
        print(f"   Check logs in the project's output directory: {os.path.abspath(synthesizer.output_dir)}")

if __name__ == "__main__":
    main() 