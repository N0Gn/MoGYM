from datetime import date
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..db import get_async_session
from ..models import CalendarEntry, DayStatusEnum, WorkoutTemplate, User
from ..users import current_active_user

router = APIRouter(prefix="/calendar", tags=["calendar"])


# ===================== SCHEMAS =====================

class CalendarEntryBase(BaseModel):
    date: date
    workout_id: str | None = None
    status: DayStatusEnum = DayStatusEnum.PLANNED
    notes: str | None = ""


class CalendarEntryCreate(CalendarEntryBase):
    pass


class CalendarEntryUpdate(BaseModel):
    workout_id: str | None = None
    status: DayStatusEnum | None = None
    notes: str | None = None


class CalendarEntryRead(BaseModel):
    id: str
    date: date
    status: DayStatusEnum
    notes: str | None
    workout_id: str | None
    workout_name: str | None

    class Config:
        from_attributes = True


# ===================== HELPERS =====================

async def _get_entry_for_user(
    entry_id: str,
    user: User,
    session: AsyncSession,
) -> CalendarEntry | None:
    result = await session.execute(
        select(CalendarEntry)
        .options(selectinload(CalendarEntry.workout))
        .where(
            CalendarEntry.id == entry_id,
            CalendarEntry.user_id == user.id,
        )
    )
    return result.scalar_one_or_none()


# ===================== ROUTES =====================

@router.get("/", response_model=list[CalendarEntryRead])
async def list_month(
    year: int,
    month: int,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    """
    Lista todas as entradas do calendário de um mês (do usuário logado).
    Ex: /calendar?year=2025&month=12
    """
    if month < 1 or month > 12:
        raise HTTPException(status_code=400, detail="month must be between 1 and 12")

    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month + 1, 1)

    result = await session.execute(
        select(CalendarEntry)
        .options(selectinload(CalendarEntry.workout))
        .where(
            CalendarEntry.user_id == user.id,
            CalendarEntry.date >= start,
            CalendarEntry.date < end,
        )
        .order_by(CalendarEntry.date)
    )
    entries = result.scalars().all()

    response: list[CalendarEntryRead] = []
    for e in entries:
        response.append(
            CalendarEntryRead(
                id=e.id,
                date=e.date,
                status=e.status,
                notes=e.notes,
                workout_id=e.workout_id,
                workout_name=e.workout.name if e.workout else None,
            )
        )
    return response


@router.post("/", response_model=CalendarEntryRead, status_code=status.HTTP_201_CREATED)
async def upsert_entry(
    data: CalendarEntryCreate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    """
    Cria ou atualiza a entrada de um dia específico para o usuário.
    Se já existir registro nesse dia, ele é atualizado.
    """

    # valida workout_id (se veio)
    if data.workout_id is not None:
        result = await session.execute(
            select(WorkoutTemplate).where(
                WorkoutTemplate.id == data.workout_id,
                WorkoutTemplate.user_id == user.id,
            )
        )
        workout = result.scalar_one_or_none()
        if not workout:
            raise HTTPException(
                status_code=400,
                detail="Invalid workout_id for this user",
            )

    # procura se já existe uma entrada nesse dia
    result = await session.execute(
        select(CalendarEntry)
        .options(selectinload(CalendarEntry.workout))
        .where(
            CalendarEntry.user_id == user.id,
            CalendarEntry.date == data.date,
        )
    )
    entry = result.scalar_one_or_none()

    if entry is None:
        # cria com id único
        entry = CalendarEntry(
            id=str(uuid4()),
            user_id=user.id,
            date=data.date,
            workout_id=data.workout_id,
            status=data.status,
            notes=data.notes or "",
        )
        session.add(entry)
    else:
        # atualiza
        entry.workout_id = data.workout_id
        entry.status = data.status
        entry.notes = data.notes or ""

    await session.commit()
    await session.refresh(entry)

    return CalendarEntryRead(
        id=entry.id,
        date=entry.date,
        status=entry.status,
        notes=entry.notes,
        workout_id=entry.workout_id,
        workout_name=entry.workout.name if entry.workout else None,
    )


@router.get("/{entry_id}", response_model=CalendarEntryRead)
async def get_entry(
    entry_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    entry = await _get_entry_for_user(entry_id, user, session)
    if not entry:
        raise HTTPException(status_code=404, detail="Calendar entry not found")

    return CalendarEntryRead(
        id=entry.id,
        date=entry.date,
        status=entry.status,
        notes=entry.notes,
        workout_id=entry.workout_id,
        workout_name=entry.workout.name if entry.workout else None,
    )


@router.patch("/{entry_id}", response_model=CalendarEntryRead)
async def update_entry(
    entry_id: str,
    data: CalendarEntryUpdate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    entry = await _get_entry_for_user(entry_id, user, session)
    if not entry:
        raise HTTPException(status_code=404, detail="Calendar entry not found")

    if data.workout_id is not None:
        result = await session.execute(
            select(WorkoutTemplate).where(
                WorkoutTemplate.id == data.workout_id,
                WorkoutTemplate.user_id == user.id,
            )
        )
        workout = result.scalar_one_or_none()
        if not workout:
            raise HTTPException(status_code=400, detail="Invalid workout_id for this user")
        entry.workout_id = data.workout_id

    if data.status is not None:
        entry.status = data.status

    if data.notes is not None:
        entry.notes = data.notes

    await session.commit()
    await session.refresh(entry)

    return CalendarEntryRead(
        id=entry.id,
        date=entry.date,
        status=entry.status,
        notes=entry.notes,
        workout_id=entry.workout_id,
        workout_name=entry.workout.name if entry.workout else None,
    )


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entry(
    entry_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    entry = await _get_entry_for_user(entry_id, user, session)
    if not entry:
        raise HTTPException(status_code=404, detail="Calendar entry not found")

    await session.delete(entry)
    await session.commit()
    return None
