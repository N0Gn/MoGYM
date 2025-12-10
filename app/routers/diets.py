# app/routers/diets.py
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_async_session
from ..models import Diet, User
from ..users import current_active_user

router = APIRouter(prefix="/diets", tags=["diets"])


# ---------- Schemas ----------

class DietBase(BaseModel):
    name: str
    description: str | None = ""
    calories: float | None = 0
    protein: float | None = 0
    carbs: float | None = 0
    fats: float | None = 0


class DietCreate(DietBase):
    pass


class DietUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    calories: float | None = None
    protein: float | None = None
    carbs: float | None = None
    fats: float | None = None


class DietRead(BaseModel):
    id: str
    name: str
    description: str | None
    calories: float
    protein: float
    carbs: float
    fats: float

    class Config:
        from_attributes = True



async def _get_diet_for_user(
    diet_id: str,
    user: User,
    session: AsyncSession,
) -> Diet | None:
    result = await session.execute(
        select(Diet).where(
            Diet.id == diet_id,
            Diet.user_id == user.id,
        )
    )
    return result.scalar_one_or_none()



@router.post(
    "/",
    response_model=DietRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_diet(
    data: DietCreate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    diet = Diet(
        id=str(uuid4()),
        user_id=user.id,
        name=data.name,
        description=data.description or "",
        calories=data.calories or 0,
        protein=data.protein or 0,
        carbs=data.carbs or 0,
        fats=data.fats or 0,
    )
    session.add(diet)
    await session.commit()
    await session.refresh(diet)
    return diet


@router.get("/", response_model=list[DietRead])
async def list_diets(
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    result = await session.execute(
        select(Diet).where(Diet.user_id == user.id).order_by(Diet.name)
    )
    return result.scalars().all()


@router.get("/{diet_id}", response_model=DietRead)
async def get_diet(
    diet_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    diet = await _get_diet_for_user(diet_id, user, session)
    if not diet:
        raise HTTPException(status_code=404, detail="Diet not found")
    return diet


@router.patch("/{diet_id}", response_model=DietRead)
async def update_diet(
    diet_id: str,
    data: DietUpdate,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    diet = await _get_diet_for_user(diet_id, user, session)
    if not diet:
        raise HTTPException(status_code=404, detail="Diet not found")

    if data.name is not None:
        diet.name = data.name
    if data.description is not None:
        diet.description = data.description
    if data.calories is not None:
        diet.calories = data.calories
    if data.protein is not None:
        diet.protein = data.protein
    if data.carbs is not None:
        diet.carbs = data.carbs
    if data.fats is not None:
        diet.fats = data.fats

    await session.commit()
    await session.refresh(diet)
    return diet


@router.delete("/{diet_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_diet(
    diet_id: str,
    session: AsyncSession = Depends(get_async_session),
    user: User = Depends(current_active_user),
):
    diet = await _get_diet_for_user(diet_id, user, session)
    if not diet:
        raise HTTPException(status_code=404, detail="Diet not found")

    await session.delete(diet)
    await session.commit()
    return None
