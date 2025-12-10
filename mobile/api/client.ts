import axios from 'axios';

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.14:8000';

let accessToken: string | null = null;

export const api = axios.create({
  baseURL: API_BASE,
});

export function setAccessToken(token: string | null) {
  accessToken = token;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    if (!config.headers) {
      config.headers = {} as any;
    }

    (config.headers as any).Authorization = `Bearer ${accessToken}`;
  }

  return config;
});
