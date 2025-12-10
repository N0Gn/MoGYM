import { api } from './client';

export interface Exercise {
  id: number;
  name: string;
  muscle_group?: string | null;
  description?: string | null;
}

export interface CreateExerciseData {
  name: string;
  muscle_group?: string;
  description?: string;
}

export async function listExercises(): Promise<Exercise[]> {
  const response = await api.get<Exercise[]>('/exercises/');
  return response.data;
}

export async function createExercise(
  data: CreateExerciseData
): Promise<Exercise> {
  const response = await api.post<Exercise>('/exercises/', data);
  return response.data;
}
