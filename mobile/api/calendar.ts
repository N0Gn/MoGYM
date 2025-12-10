// mobile/api/calendar.ts
import { api } from './client';

export type DayStatus = 'PLANNED' | 'DONE' | 'MISSED' | 'REST';

export type CalendarEntry = {
  id: string;
  date: string; // ISO: "2025-12-09"
  status: DayStatus;
  notes: string | null;
  workout_id: string | null;
  workout_name: string | null;
};

export type CalendarEntryCreate = {
  date: string; // ISO (YYYY-MM-DD)
  workout_id?: string | null;
  status?: DayStatus;
  notes?: string | null;
};

export async function listCalendarEntries(
  year: number,
  month: number,
): Promise<CalendarEntry[]> {
  const res = await api.get<CalendarEntry[]>('/calendar/', {
    params: { year, month },
  });
  return res.data;
}

export async function upsertCalendarEntry(
  payload: CalendarEntryCreate,
): Promise<CalendarEntry> {
  const res = await api.post<CalendarEntry>('/calendar/', payload);
  return res.data;
}

export async function deleteCalendarEntry(entryId: string): Promise<void> {
  await api.delete(`/calendar/${entryId}`);
}
