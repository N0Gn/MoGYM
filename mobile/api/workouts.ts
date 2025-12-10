import { api } from './client';

export interface WorkoutExercisePayload {
  exercise_id: string;
  order: number;
  sets: number;
  reps: number;
  load: number;
  rest_seconds: number;
}


export interface WorkoutExercise extends WorkoutExercisePayload {
  id: string;
  exercise_name: string;
}

export interface Workout {
  id: string;
  name: string;
  description?: string | null;
  exercises: WorkoutExercise[];
}

export interface CreateWorkoutData {
  name: string;
  description?: string;
  exercises: WorkoutExercisePayload[];
}

export async function listWorkouts(): Promise<Workout[]> {
  const response = await api.get<Workout[]>('/workouts/');
  return response.data;
}

export async function createWorkout(data: CreateWorkoutData): Promise<Workout> {
  const response = await api.post<Workout>('/workouts/', data);
  return response.data;
}
