# app/routers/records.py
from uuid import uuid4
from datetime import datetime, date

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..db import get_async_session
from ..models import ExerciseRecord, Exercise, User
from ..users import current_active_user

router = APIRouter(prefix="/records", tags=["records"])


# ---------- Schemas ----------

class ExerciseRecordBase(BaseModel):
    exercise_id: str
    weight: float
    reps: int
    created_at: datetime | None = None


class ExerciseRecordCreate(ExerciseRecordBase):
    pass


class ExerciseRecordRead(BaseModel):
    id: str
    exercise_id: str
    weight: float
    reps: int
    created_at: datetime
    exercise_name: str

    class Config:
        from_attributes = True


# ---------- Função auxiliar ----------

async def _get_record_for_user(
    record_id: str,
    user: User,
    session: AsyncSession,
) -> ExerciseRecord | None:
    result = await session.execute(
        select(ExerciseRecord)
        .options(selectinload(ExerciseRecord.exercise))
        .where(
            ExerciseRecord.id == record_id,
            ExerciseRecord.user_id == user.id,
        )
    )
    return result.scalar_one_or_none()


# ---------- Rotas ----------

@router.post(
    "/",
    response_model=ExerciseRecordRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_record(
    data: ExerciseRecordCreate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    # valida se o exercício existe e pertence ao usuário
    result = await session.execute(
        select(Exercise).where(
            Exercise.id == data.exercise_id,
            Exercise.user_id == user.id,
        )
    )
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=400, detail="Invalid exercise_id for this user")

    record = ExerciseRecord(
        id=str(uuid4()),
        user_id=user.id,
        exercise_id=data.exercise_id,
        weight=data.weight,
        reps=data.reps,
        created_at=data.created_at or datetime.utcnow(),
    )
    session.add(record)
    await session.commit()
    await session.refresh(record)

    return ExerciseRecordRead(
        id=record.id,
        exercise_id=record.exercise_id,
        weight=record.weight,
        reps=record.reps,
        created_at=record.created_at,
        exercise_name=exercise.name,
    )


@router.get("/", response_model=list[ExerciseRecordRead])
async def list_records(
    exercise_id: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    """
    Lista registros do usuário.
    Filtros opcionais:
      - exercise_id
      - intervalo de datas (start_date, end_date)
    """
    query = (
        select(ExerciseRecord)
        .options(selectinload(ExerciseRecord.exercise))
        .where(ExerciseRecord.user_id == user.id)
        .order_by(ExerciseRecord.created_at)
    )

    if exercise_id is not None:
        query = query.where(ExerciseRecord.exercise_id == exercise_id)

    if start_date is not None:
        query = query.where(ExerciseRecord.created_at >= datetime.combine(start_date, datetime.min.time()))
    if end_date is not None:
        query = query.where(ExerciseRecord.created_at <= datetime.combine(end_date, datetime.max.time()))

    result = await session.execute(query)
    records = result.scalars().all()

    response: list[ExerciseRecordRead] = []
    for r in records:
        response.append(
            ExerciseRecordRead(
                id=r.id,
                exercise_id=r.exercise_id,
                weight=r.weight,
                reps=r.reps,
                created_at=r.created_at,
                exercise_name=r.exercise.name,
            )
        )
    return response


@router.get("/{record_id}", response_model=ExerciseRecordRead)
async def get_record(
    record_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    record = await _get_record_for_user(record_id, user, session)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")

    return ExerciseRecordRead(
        id=record.id,
        exercise_id=record.exercise_id,
        weight=record.weight,
        reps=record.reps,
        created_at=record.created_at,
        exercise_name=record.exercise.name,
    )


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_record(
    record_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    record = await _get_record_for_user(record_id, user, session)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")

    await session.delete(record)
    await session.commit()
    return None
