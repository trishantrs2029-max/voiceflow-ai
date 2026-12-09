from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class TranscriptionBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    text: str = Field(..., min_length=1)
    language: str = Field(default="auto", min_length=1, max_length=50)
    duration: float = Field(default=0.0, ge=0.0)

    @field_validator("title", "text", "language")
    @classmethod
    def must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Field cannot be empty or whitespace only.")
        return stripped


class TranscriptionCreate(TranscriptionBase):
    pass


class TranscriptionUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    text: str | None = Field(default=None, min_length=1)
    language: str | None = Field(default=None, min_length=1, max_length=50)
    duration: float | None = Field(default=None, ge=0.0)

    @field_validator("title", "text", "language")
    @classmethod
    def must_not_be_blank_if_provided(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Field cannot be empty or whitespace only.")
        return stripped


class TranscriptionResponse(BaseModel):
    id: int
    title: str
    text: str
    language: str
    duration: float
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedTranscriptions(BaseModel):
    items: list[TranscriptionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


SortOrder = Literal["newest", "oldest"]
