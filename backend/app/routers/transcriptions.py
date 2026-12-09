import math
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Transcription
from app.schemas import (
    PaginatedTranscriptions,
    SortOrder,
    TranscriptionCreate,
    TranscriptionResponse,
    TranscriptionUpdate,
)

router = APIRouter(prefix="/api/transcriptions", tags=["transcriptions"])


@router.get("", response_model=PaginatedTranscriptions)
def list_transcriptions(
    search: str | None = Query(default=None, description="Search by title or text"),
    language: str | None = Query(default=None, description="Filter by language"),
    sort: SortOrder = Query(default="newest", description="Sort by newest or oldest"),
    page: int = Query(default=1, ge=1, description="Page number"),
    page_size: int = Query(default=10, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
) -> PaginatedTranscriptions:
    try:
        query = db.query(Transcription)

        if search and search.strip():
            term = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    Transcription.title.ilike(term),
                    Transcription.text.ilike(term),
                )
            )

        if language and language.strip() and language.strip().lower() != "all":
            query = query.filter(Transcription.language == language.strip())

        order_clause = (
            desc(Transcription.created_at)
            if sort == "newest"
            else asc(Transcription.created_at)
        )
        query = query.order_by(order_clause, desc(Transcription.id))

        total = query.count()
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        offset = (page - 1) * page_size
        items = query.offset(offset).limit(page_size).all()

        return PaginatedTranscriptions(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch transcriptions from database.",
        ) from exc


@router.get("/{transcription_id}", response_model=TranscriptionResponse)
def get_transcription(
    transcription_id: int,
    db: Session = Depends(get_db),
) -> Transcription:
    try:
        transcription = (
            db.query(Transcription)
            .filter(Transcription.id == transcription_id)
            .first()
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while fetching transcription.",
        ) from exc

    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transcription with id {transcription_id} not found.",
        )
    return transcription


@router.post(
    "",
    response_model=TranscriptionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transcription(
    payload: TranscriptionCreate,
    db: Session = Depends(get_db),
) -> Transcription:
    transcription = Transcription(
        title=payload.title,
        text=payload.text,
        language=payload.language,
        duration=payload.duration,
    )
    try:
        db.add(transcription)
        db.commit()
        db.refresh(transcription)
        return transcription
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save transcription to database.",
        ) from exc


@router.put("/{transcription_id}", response_model=TranscriptionResponse)
def update_transcription(
    transcription_id: int,
    payload: TranscriptionUpdate,
    db: Session = Depends(get_db),
) -> Transcription:
    try:
        transcription = (
            db.query(Transcription)
            .filter(Transcription.id == transcription_id)
            .first()
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while looking up transcription.",
        ) from exc

    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transcription with id {transcription_id} not found.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(transcription, field, value)

    try:
        db.commit()
        db.refresh(transcription)
        return transcription
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update transcription.",
        ) from exc


@router.delete("/{transcription_id}")
def delete_transcription(
    transcription_id: int,
    db: Session = Depends(get_db),
) -> dict[str, int | str]:
    try:
        transcription = (
            db.query(Transcription)
            .filter(Transcription.id == transcription_id)
            .first()
        )
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while looking up transcription.",
        ) from exc

    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transcription with id {transcription_id} not found.",
        )

    try:
        db.delete(transcription)
        db.commit()
        return {"message": "Transcription deleted successfully", "id": transcription_id}
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete transcription.",
        ) from exc
