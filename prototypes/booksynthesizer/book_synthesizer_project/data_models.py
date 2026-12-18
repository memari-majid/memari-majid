import os # Keep for os.urandom if used in default_factory directly
from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum

# === DATA STRUCTURES & ENUMS ===

class TaskStatus(Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    WAITING_FOR_HUMAN_INPUT = "WAITING_FOR_HUMAN_INPUT"
    HUMAN_REVIEW_COMPLETED = "HUMAN_REVIEW_COMPLETED"

@dataclass
class BookSource:
    title: str
    author: str
    path: str
    format: str
    year: Optional[int] = None
    tags: List[str] = field(default_factory=list)
    processed: bool = False
    id: str = field(default_factory=lambda: f"book_{datetime.now().strftime('%Y%m%d%H%M%S%f')}")

@dataclass
class BookConcept:
    name: str
    description: str
    source_books: List[str]
    importance: int = 0
    related_concepts: List[str] = field(default_factory=list)
    examples: List[str] = field(default_factory=list)
    id: str = field(default_factory=lambda: f"concept_{datetime.now().strftime('%Y%m%d%H%M%S%f')}")

@dataclass
class BookSection:
    title: str
    content: str 
    concepts: List[str] 
    source_references: List[Dict[str, Any]] 
    section_type: str  
    order: int
    parent_id: Optional[str] = None 
    id: str = field(default_factory=lambda: f"section_{datetime.now().strftime('%Y%m%d%H%M%S%f')}")
    status: str = TaskStatus.PENDING.value
    human_approved: Optional[bool] = None
    human_feedback: Optional[str] = None
    word_count: int = 0
    description_from_outline: Optional[str] = None

@dataclass
class BookOutline:
    title: str
    subtitle: str
    author: str
    description: str 
    sections: List[BookSection] = field(default_factory=list) 
    concepts: List[str] = field(default_factory=list) 
    audience: str = "General"
    style: str = "Academic"
    estimated_word_count: int = 0
    central_narrative_thread: Optional[str] = None
    unique_contribution: Optional[str] = None
    synthesized_themes: List[str] = field(default_factory=list)

@dataclass
class ProjectData:
    id: str = field(default_factory=lambda: f"project_{datetime.now().strftime('%Y%m%d%H%M%S')}_{os.urandom(4).hex()}")
    project_name: str = "New Book Project"
    sources_json: str = "[]"
    vector_stores_paths_json: str = "{}"
    extracted_concepts_json: str = "{}"
    book_outline_json: Optional[str] = None
    status: str = TaskStatus.PENDING.value
    status_message: str = "Initialized"
    current_task_name: Optional[str] = None
    last_updated: str = field(default_factory=lambda: datetime.now().isoformat())
    error_log_json: str = "[]"
    outline_approved: Optional[bool] = None
    human_feedback_outline: Optional[str] = None 