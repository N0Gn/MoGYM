# app/routers/workouts.py
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..db import get_async_session
from ..models import WorkoutTemplate, WorkoutExercise, Exercise, User
from ..users import current_active_user

router = APIRouter(prefix="/workouts", tags=["workouts"])


# ---------- Schemas Pydantic ----------

class WorkoutExerciseBase(BaseModel):
    exercise_id: str
    order: int
    sets: int
    reps: int
    load: float
    rest_seconds: int


class WorkoutExerciseCreate(WorkoutExerciseBase):
    pass


class WorkoutExerciseRead(WorkoutExerciseBase):
    id: str
    exercise_name: str

    class Config:
        from_attributes = True


class WorkoutTemplateBase(BaseModel):
    name: str
    description: str | None = ""


class WorkoutTemplateCreate(WorkoutTemplateBase):
    exercises: list[WorkoutExerciseCreate]


class WorkoutTemplateRead(WorkoutTemplateBase):
    id: str
    exercises: list[WorkoutExerciseRead]

    class Config:
        from_attributes = True


# ---------- Funções auxiliares ----------

async def _get_workout_for_user(
    workout_id: str,
    user: User,
    session: AsyncSession,
) -> WorkoutTemplate | None:
    result = await session.execute(
        select(WorkoutTemplate)
        .options(selectinload(WorkoutTemplate.exercises).selectinload(WorkoutExercise.exercise))
        .where(
            WorkoutTemplate.id == workout_id,
            WorkoutTemplate.user_id == user.id,
        )
    )
    return result.scalar_one_or_none()


# ---------- Rotas ----------

@router.get("/", response_model=list[WorkoutTemplateRead])
async def list_workouts(
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    result = await session.execute(
        select(WorkoutTemplate)
        .options(selectinload(WorkoutTemplate.exercises).selectinload(WorkoutExercise.exercise))
        .where(WorkoutTemplate.user_id == user.id)
        .order_by(WorkoutTemplate.name)
    )
    workouts = result.scalars().unique().all()

    # transformar para incluir exercise_name
    response: list[WorkoutTemplateRead] = []
    for w in workouts:
        exercises_read: list[WorkoutExerciseRead] = []
        for we in w.exercises:
            exercises_read.append(
                WorkoutExerciseRead(
                    id=we.id,
                    exercise_id=we.exercise_id,
                    order=we.order,
                    sets=we.sets,
                    reps=we.reps,
                    load=we.load,
                    rest_seconds=we.rest_seconds,
                    exercise_name=we.exercise.name,
                )
            )

        response.append(
            WorkoutTemplateRead(
                id=w.id,
                name=w.name,
                description=w.description,
                exercises=exercises_read,
            )
        )

    return response


@router.post("/", response_model=WorkoutTemplateRead, status_code=status.HTTP_201_CREATED)
async def create_workout(
    data: WorkoutTemplateCreate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    # valida se todos os exercícios existem e pertencem ao usuário
    exercise_ids = {e.exercise_id for e in data.exercises}
    if exercise_ids:
        result = await session.execute(
            select(Exercise).where(
                Exercise.id.in_(exercise_ids),
                Exercise.user_id == user.id,
            )
        )
        found = {ex.id for ex in result.scalars().all()}
        if found != exercise_ids:
            raise HTTPException(status_code=400, detail="Invalid exercise_id for this user")

    workout = WorkoutTemplate(
        id=str(uuid4()),
        user_id=user.id,
        name=data.name,
        description=data.description or "",
    )
    session.add(workout)
    await session.flush()  # garante que workout.id existe para FK

    workout_exercises: list[WorkoutExercise] = []
    for e in data.exercises:
        we = WorkoutExercise(
            id=str(uuid4()),
            workout_id=workout.id,
            exercise_id=e.exercise_id,
            order=e.order,
            sets=e.sets,
            reps=e.reps,
            load=e.load,
            rest_seconds=e.rest_seconds,
        )
        session.add(we)
        workout_exercises.append(we)

    await session.commit()

    # recarrega com relationships
    await session.refresh(workout)
    result = await session.execute(
        select(WorkoutTemplate)
        .options(selectinload(WorkoutTemplate.exercises).selectinload(WorkoutExercise.exercise))
        .where(WorkoutTemplate.id == workout.id)
    )
    workout = result.scalar_one()

    exercises_read: list[WorkoutExerciseRead] = []
    for we in workout.exercises:
        exercises_read.append(
            WorkoutExerciseRead(
                id=we.id,
                exercise_id=we.exercise_id,
                order=we.order,
                sets=we.sets,
                reps=we.reps,
                load=we.load,
                rest_seconds=we.rest_seconds,
                exercise_name=we.exercise.name,
            )
        )

    return WorkoutTemplateRead(
        id=workout.id,
        name=workout.name,
        description=workout.description,
        exercises=exercises_read,
    )


@router.get("/{workout_id}", response_model=WorkoutTemplateRead)
async def get_workout(
    workout_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    workout = await _get_workout_for_user(workout_id, user, session)
    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")

    exercises_read: list[WorkoutExerciseRead] = []
    for we in workout.exercises:
        exercises_read.append(
            WorkoutExerciseRead(
                id=we.id,
                exercise_id=we.exercise_id,
                order=we.order,
                sets=we.sets,
                reps=we.reps,
                load=we.load,
                rest_seconds=we.rest_seconds,
                exercise_name=we.exercise.name,
            )
        )

    return WorkoutTemplateRead(
        id=workout.id,
        name=workout.name,
        description=workout.description,
        exercises=exercises_read,
    )


@router.delete("/{workout_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workout(
    workout_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    workout = await _get_workout_for_user(workout_id, user, session)
    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")

    await session.delete(workout)  # cascata apaga WorkoutExercise
    await session.commit()
    return None
