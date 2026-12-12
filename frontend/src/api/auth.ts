import { apiRequest } from './client';
import type { LoginRequest, RegisterRequest, TokenResponse, UserProfile } from '../types/auth';

export async function loginUser(credentials: LoginRequest): Promise<TokenResponse> {
  return apiRequest<TokenResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
    token: null,
  });
}

export async function registerUser(payload: RegisterRequest): Promise<UserProfile> {
  return apiRequest<UserProfile>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    token: null,
  });
}

export async function getCurrentUser(token?: string): Promise<UserProfile> {
  return apiRequest<UserProfile>('/auth/me', {
    method: 'GET',
    token,
  });
}
