import type { UserResponse } from './models.ts';

const TOKEN_KEY = 'meeting-recorder.token';
const USER_KEY = 'meeting-recorder.user';

export function findToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function findSessionUser(): UserResponse | null {
  const storedUser = localStorage.getItem(USER_KEY);
  return storedUser ? (JSON.parse(storedUser) as UserResponse) : null;
}

export function saveSession(token: string, user: UserResponse): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
