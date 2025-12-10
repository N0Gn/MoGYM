import { api } from './client';

export type Diet = {
  id: string;
  name: string;
  description: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
};

export type DietCreate = {
  name: string;
  description?: string | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fats?: number | null;
};

export async function listDiets(): Promise<Diet[]> {
  const res = await api.get<Diet[]>('/diets/');
  return res.data;
}

export async function createDiet(payload: DietCreate): Promise<Diet> {
  const body = {
    name: payload.name,
    description: payload.description ?? '',
    calories: payload.calories ?? 0,
    protein: payload.protein ?? 0,
    carbs: payload.carbs ?? 0,
    fats: payload.fats ?? 0,
  };

  const res = await api.post<Diet>('/diets/', body);
  return res.data;
}

export async function deleteDiet(dietId: string): Promise<void> {
  await api.delete(`/diets/${dietId}`);
}
