import { useMemo } from 'react';
import { api } from './api.ts';
import { useLoad } from './hooks.ts';
import type { UserResponse } from './models.ts';

export function useUsers(): { findUser: (userId: number | null) => UserResponse | undefined } {
  const { data } = useLoad(() => api.getUsers(), []);
  const usersById = useMemo(() => new Map((data ?? []).map((user) => [user.userId, user])), [data]);
  return {
    findUser: (userId) => (userId === null ? undefined : usersById.get(userId)),
  };
}
