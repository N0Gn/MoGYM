from __future__ import annotations

from datetime import datetime, date
from uuid import UUID

import enum
from sqlalchemy import String, ForeignKey, Integer, Float, Date, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from fastapi_users_db_sqlalchemy import SQLAlchemyBaseUserTableUUID

from .db import Base


class User(SQLAlchemyBaseUserTableUUID, Base):
    __tablename__ = "user"
    # Campos extras podem ser adicionados aqui depois, ex:
    # full_name: Mapped[str | None] = mapped_column(String(100), nullable=True)


class Exercise(Base):
    __tablename__ = "exercise"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("user.id"))
    name: Mapped[str] = mapped_column(String(100))
    muscle_group: Mapped[str] = mapped_column(String(50))
    description: Mapped[str] = mapped_column(String(255), default="")

    user: Mapped["User"] = relationship(backref="exercises")


class WorkoutTemplate(Base):
    __tablename__ = "workout_template"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("user.id"))
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(String(255), default="")

    user: Mapped["User"] = relationship(backref="workout_templates")
    exercises: Mapped[list["WorkoutExercise"]] = relationship(
        back_populates="workout",
        cascade="all, delete-orphan",
    )


class WorkoutExercise(Base):
    __tablename__ = "workout_exercise"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    workout_id: Mapped[str] = mapped_column(ForeignKey("workout_template.id"))
    exercise_id: Mapped[str] = mapped_column(ForeignKey("exercise.id"))

    order: Mapped[int] = mapped_column(Integer)
    sets: Mapped[int] = mapped_column(Integer)
    reps: Mapped[int] = mapped_column(Integer)
    load: Mapped[float] = mapped_column(Float)
    rest_seconds: Mapped[int] = mapped_column(Integer)

    workout: Mapped["WorkoutTemplate"] = relationship(back_populates="exercises")
    exercise: Mapped["Exercise"] = relationship()


class ExerciseRecord(Base):
    __tablename__ = "exercise_record"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("user.id"))
    exercise_id: Mapped[str] = mapped_column(ForeignKey("exercise.id"))
    weight: Mapped[float] = mapped_column(Float)
    reps: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)

    user: Mapped["User"] = relationship(backref="exercise_records")
    exercise: Mapped["Exercise"] = relationship()


class Diet(Base):
    __tablename__ = "diet"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("user.id"))
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(String(255), default="")

    calories: Mapped[float] = mapped_column(Float, default=0)
    protein: Mapped[float] = mapped_column(Float, default=0)
    carbs: Mapped[float] = mapped_column(Float, default=0)
    fats: Mapped[float] = mapped_column(Float, default=0)

    user: Mapped["User"] = relationship(backref="diets")


class DayStatusEnum(str, enum.Enum):
    PLANNED = "planned"
    DONE = "done"
    MISSED = "missed"


class CalendarEntry(Base):
    __tablename__ = "calendar_entry"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("user.id"))
    date: Mapped[date] = mapped_column(Date)

    workout_id: Mapped[str | None] = mapped_column(
        ForeignKey("workout_template.id"),
        nullable=True,
    )
    status: Mapped[DayStatusEnum] = mapped_column(
        Enum(DayStatusEnum),
        default=DayStatusEnum.PLANNED,
    )
    notes: Mapped[str] = mapped_column(String(255), default="")

    user: Mapped["User"] = relationship(backref="calendar_entries")
    workout: Mapped["WorkoutTemplate"] = relationship()
