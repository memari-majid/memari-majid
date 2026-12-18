import sqlite3
import json
import logging
from typing import Dict, Optional
from dataclasses import asdict # Ensure asdict is imported
from datetime import datetime

# Assuming data_models.py is in the same directory or accessible in PYTHONPATH
from .data_models import ProjectData, TaskStatus # Relative import for package structure

DB_NAME = "book_synthesizer_projects_v2.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    # Ensure all fields from ProjectData are columns here
    # Note: SQLite does not have a separate BOOLEAN type, stores as INTEGER 0 or 1
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        project_name TEXT NOT NULL,
        sources_json TEXT,
        vector_stores_paths_json TEXT,
        extracted_concepts_json TEXT,
        book_outline_json TEXT,
        status TEXT,
        status_message TEXT,
        current_task_name TEXT,
        last_updated TEXT,
        error_log_json TEXT,
        outline_approved INTEGER, 
        human_feedback_outline TEXT
    )
    """)
    conn.commit()
    conn.close()
    logging.info(f"Database {DB_NAME} initialized/checked.")

# Call init_db() once when this module is loaded
# init_db() # This can be called from main_synthesizer.py instead to ensure it runs at startup of app

def _project_data_to_row_dict(pd_obj: ProjectData) -> Dict:
    row = asdict(pd_obj)
    # Convert boolean to INTEGER for SQLite compatibility
    if 'outline_approved' in row and row['outline_approved'] is not None:
        row['outline_approved'] = 1 if row['outline_approved'] else 0
    # Add any other boolean conversions if new boolean fields are added to ProjectData
    return row

def _row_dict_to_project_data(row_dict: Dict) -> ProjectData:
    # Convert INTEGER back to boolean
    if 'outline_approved' in row_dict and row_dict['outline_approved'] is not None:
        row_dict['outline_approved'] = bool(row_dict['outline_approved'])
    
    # Ensure all fields expected by ProjectData are present, providing defaults if necessary
    # This is important if the DB schema and dataclass diverge over time.
    # Get all field names from the dataclass definition
    expected_fields = ProjectData.__dataclass_fields__.keys()
    
    # Create a new dictionary with only the expected fields, using defaults from ProjectData if a key is missing
    # This requires ProjectData to have sensible defaults for all fields or careful handling here.
    # For simplicity, we'll assume defaults are handled by the dataclass itself for missing keys, 
    # if the constructor is called with **filtered_row_dict.
    # However, it's safer to explicitly provide defaults for critical missing fields.
    
    filtered_row_dict = {k: v for k, v in row_dict.items() if k in expected_fields}
    
    # Add default values for any missing fields that are required by ProjectData constructor
    # This is crucial if the DB might have rows with fewer columns than the current dataclass definition
    for field_name in expected_fields:
        if field_name not in filtered_row_dict:
            # Try to get default from dataclass field definition (if possible, else use hardcoded default)
            # This part can be complex; for simplicity, we rely on ProjectData having good defaults.
            # Example for a missing field that *must* have a default:
            if field_name == 'sources_json' and field_name not in filtered_row_dict:
                filtered_row_dict[field_name] = "[]"
            elif field_name == 'vector_stores_paths_json' and field_name not in filtered_row_dict:
                 filtered_row_dict[field_name] = "{}"
            elif field_name == 'extracted_concepts_json' and field_name not in filtered_row_dict:
                 filtered_row_dict[field_name] = "{}"
            elif field_name == 'error_log_json' and field_name not in filtered_row_dict:
                 filtered_row_dict[field_name] = "[]"
            # Add more explicit defaults as needed if they are not well-handled by ProjectData defaults

    return ProjectData(**filtered_row_dict)

def save_project(project_data: ProjectData):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    data_dict = _project_data_to_row_dict(project_data)
    
    # Ensure all columns defined in the table are present in data_dict, or handle appropriately
    # This example assumes data_dict keys match table columns. For robust code, explicitly list columns.
    columns = list(data_dict.keys())
    placeholders = ", ".join(["?"] * len(columns))
    values = [data_dict[col] for col in columns]
    
    try:
        cursor.execute(f"""
        INSERT OR REPLACE INTO projects ({', '.join(columns)}) 
        VALUES ({placeholders})
        """, tuple(values))
        conn.commit()
        logging.info(f"Saved project {project_data.id} to database.")
    except sqlite3.Error as e:
        logging.error(f"SQLite error saving project {project_data.id}: {e} - Data: {data_dict}")
    finally:
        conn.close()

def load_project(project_id: str) -> Optional[ProjectData]:
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row 
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM projects WHERE id = ?", (project_id,))
        row = cursor.fetchone()
        if row:
            project_data = _row_dict_to_project_data(dict(row))
            logging.info(f"Loaded project {project_id} ({project_data.project_name}) from database.")
            return project_data
        else:
            logging.warning(f"Project {project_id} not found in database.")
            return None
    except sqlite3.Error as e:
        logging.error(f"SQLite error loading project {project_id}: {e}")
        return None
    finally:
        conn.close()

def update_project_task_status(project_id: str, status: TaskStatus, message: str, current_task: Optional[str] = None):
    # This function should be robust to project not existing, though called by agent implies it exists.
    pd_obj = load_project(project_id)
    if pd_obj:
        pd_obj.status = status.value
        pd_obj.status_message = message
        if current_task is not None: # Allow clearing current_task by passing None
            pd_obj.current_task_name = current_task
        pd_obj.last_updated = datetime.now().isoformat()
        save_project(pd_obj) # Save the updated object
        logging.info(f"Updated project {project_id} status to {status.value}: {message}")
    else:
        logging.error(f"Cannot update status for non-existent project ID: {project_id}")

# Example of how to use from another module (e.g., supervisor_cli.py or main_synthesizer.py):
# from .db_utils import init_db, save_project, load_project # if in a package
# init_db() # Call once at application startup 