from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    email: str
    role: str


class AIConfigOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    display_name: str
    active_model: str
    temperature: float
    system_prompt: str
    updated_at: datetime


class AIConfigUpdate(BaseModel):
    display_name: str = Field(min_length=1, max_length=120)
    active_model: str = Field(min_length=1, max_length=120)
    temperature: float = Field(ge=0.0, le=1.0)
    system_prompt: str = Field(min_length=10)


class CulturalQuizBase(BaseModel):
    question_hi_en: str = Field(min_length=3)
    options_json: list[str] = Field(min_length=2, max_length=6)
    correct_option: int = Field(ge=0)
    explanation: str = Field(min_length=3)
    is_active: bool = True


class CulturalQuizCreate(CulturalQuizBase):
    pass


class CulturalQuizUpdate(BaseModel):
    question_hi_en: Optional[str] = Field(default=None, min_length=3)
    options_json: Optional[list[str]] = Field(default=None, min_length=2, max_length=6)
    correct_option: Optional[int] = Field(default=None, ge=0)
    explanation: Optional[str] = Field(default=None, min_length=3)
    is_active: Optional[bool] = None


class CulturalQuizOut(CulturalQuizBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class StageConfigOut(BaseModel):
    display_name: str
    active_model: str
    temperature: float
    ollama_connected: bool
    quizzes: list[CulturalQuizOut]


class StageChatRequest(BaseModel):
    gesture_cue: str = "chat"
    text: str = ""
    language: str = "hindi"
    model: Optional[str] = None
    history: list[dict[str, str]] = Field(default_factory=list)


class StageChatOut(BaseModel):
    ollama_connected: bool
    model_used: str
    latency_ms: int
    response: str
    reason: Optional[str] = None


class HealthOut(BaseModel):
    status: str
    service: str
    postgres_connected: bool
    postgres_port: int
    postgres_db: str
    ollama_connected: bool
    ollama_url: str
    ollama_models_count: int


class AdminOverviewOut(BaseModel):
    display_name: str
    active_model: str
    temperature: float
    avg_latency_ms: float
    total_guest_sessions: int
    total_interactions: int
    active_quizzes_count: int
    postgres_connected: bool
    postgres_port: int
    postgres_db: str
    ollama_connected: bool


class OllamaModelInfo(BaseModel):
    name: str
    size: Optional[int] = None
    modified_at: Optional[str] = None
    digest: Optional[str] = None
    parameter_size: Optional[str] = None
    family: Optional[str] = None


class OllamaPullRequest(BaseModel):
    model: str = Field(min_length=1, max_length=120)


class GestureLogOut(BaseModel):
    id: int
    session_id: int
    session_code: str
    gesture_cue: str
    model_used: str
    latency_ms: int
    prompt_input: str
    ai_response: str
    created_at: datetime


class LogsPaginatedOut(BaseModel):
    items: list[GestureLogOut]
    total: int
    page: int
    page_size: int
