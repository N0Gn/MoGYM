# app/routers/exercises.py
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_async_session
from ..models import Exercise, User
from ..users import current_active_user

router = APIRouter(prefix="/exercises", tags=["exercises"])


# --------- Schemas Pydantic ---------
class ExerciseBase(BaseModel):
    name: str
    muscle_group: str
    description: str | None = ""


class ExerciseCreate(ExerciseBase):
    pass


class ExerciseRead(ExerciseBase):
    id: str

    class Config:
        from_attributes = True


# --------- Rotas ---------
@router.get("/", response_model=list[ExerciseRead])
async def list_exercises(
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    result = await session.execute(
        select(Exercise).where(Exercise.user_id == user.id)
    )
    return result.scalars().all()


@router.post("/", response_model=ExerciseRead, status_code=status.HTTP_201_CREATED)
async def create_exercise(
    data: ExerciseCreate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    exercise = Exercise(
        id=str(uuid4()),
        user_id=user.id,
        name=data.name,
        muscle_group=data.muscle_group,
        description=data.description or "",
    )
    session.add(exercise)
    await session.commit()
    await session.refresh(exercise)
    return exercise


@router.get("/{exercise_id}", response_model=ExerciseRead)
async def get_exercise(
    exercise_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    result = await session.execute(
        select(Exercise).where(
            Exercise.id == exercise_id,
            Exercise.user_id == user.id,
        )
    )
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")
    return exercise


@router.delete("/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exercise(
    exercise_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    result = await session.execute(
        select(Exercise).where(
            Exercise.id == exercise_id,
            Exercise.user_id == user.id,
        )
    )
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    await session.delete(exercise)
    await session.commit()
    return None
