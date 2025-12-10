import axios from "axios";

export const BASE_URL = "http://192.168.0.100:8000"; 


export const api = axios.create({
  baseURL: BASE_URL,
});

export async function login(email: string, password: string) {
  const params = new URLSearchParams();
  params.append("username", email);
  params.append("password", password);

  const res = await api.post("/auth/jwt/login", params, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  return res.data;
}

export async function getWorkouts(token: string) {
  const res = await api.get("/workouts", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
}

export async function getCalendar(token: string, year: number, month: number) {
  const res = await api.get("/calendar", {
    headers: { Authorization: `Bearer ${token}` },
    params: { year, month },
  });
  return res.data;
}

export async function getDiets(token: string) {
  const res = await api.get("/diets", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
}
