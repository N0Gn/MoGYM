import axios from 'axios';
import { api, setAccessToken } from './client';

interface LoginResponse {
  access_token: string;
  token_type: 'bearer';
}

export async function login(email: string, password: string) {
  const formData = new FormData();
  formData.append('username', email);
  formData.append('password', password);

  const response = await api.post<LoginResponse>('/auth/jwt/login', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  const token = response.data.access_token;
  setAccessToken(token);
  return token;
}

export async function register(name: string, email: string, password: string) {
  try {
    const response = await api.post('/auth/register', {
      email,
      password,
      full_name: name, 
    });

    return response.data;
  } catch (err: any) {
    if (axios.isAxiosError(err)) {
      console.log('ERRO REGISTER:', err.response?.status, err.response?.data);
      throw err;
    }
    console.log('ERRO REGISTER GENÉRICO:', err);
    throw err;
  }
}

export function logout() {
  setAccessToken(null);
}
