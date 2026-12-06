import type { Api } from './api.ts';
import { clearSession, findToken } from './session.ts';

// Real backend through the gateway. Paths follow the gateway routes in the README; the request and
// response shapes are the frontend's proposal until the contracts are agreed.

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = findToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const response = await fetch(`/api${path}`, { ...init, headers });
  if (response.status === 401 && token) {
    clearSession();
    window.location.assign('/login');
  }
  return response;
}

function failure(path: string, init: RequestInit, response: Response): Error {
  return new Error(`${init.method ?? 'GET'} /api${path} failed (${response.status})`);
}

async function sendJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await send(path, init);
  if (!response.ok) {
    throw failure(path, init, response);
  }
  return (await response.json()) as T;
}

async function findResponse(path: string): Promise<Response | null> {
  const response = await send(path);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw failure(path, {}, response);
  }
  return response;
}

function postJson(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export const httpApi: Api = {
  login: (request) => sendJson('/auth/login', postJson(request)),
  getUsers: () => sendJson('/users'),
  getMeetings: (query) =>
    sendJson(query ? `/meetings?query=${encodeURIComponent(query)}` : '/meetings'),
  getMeeting: (meetingId) => sendJson(`/meetings/${meetingId}`),
  createMeeting: (title, audioFile) => {
    const form = new FormData();
    form.append('title', title);
    form.append('audioFile', audioFile);
    return sendJson('/meetings', { method: 'POST', body: form });
  },
  findTranscript: async (meetingId) => {
    const response = await findResponse(`/meetings/${meetingId}/transcript`);
    return response ? response.json() : null;
  },
  findAudioFileUrl: async (meetingId) => {
    const response = await findResponse(`/meetings/${meetingId}/audio-file`);
    return response ? URL.createObjectURL(await response.blob()) : null;
  },
  getTasks: (meetingId) =>
    sendJson(meetingId === undefined ? '/tasks' : `/tasks?meetingId=${meetingId}`),
  getProposals: () => sendJson('/proposals'),
  approveProposal: (proposalId) => sendJson(`/proposals/${proposalId}/approve`, { method: 'POST' }),
  rejectProposal: (proposalId) => sendJson(`/proposals/${proposalId}/reject`, { method: 'POST' }),
  runReview: () => sendJson('/proposals/reviews', { method: 'POST' }),
};
