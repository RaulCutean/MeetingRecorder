import type {
  LoginRequest,
  LoginResponse,
  MeetingResponse,
  ProposalResponse,
  TaskResponse,
  TranscriptResponse,
  UserResponse,
} from './models.ts';
import { httpApi } from './http-api.ts';
import { mockApi } from './mock-api.ts';

export interface Api {
  login(request: LoginRequest): Promise<LoginResponse>;
  getUsers(): Promise<UserResponse[]>;
  getMeetings(query?: string): Promise<MeetingResponse[]>;
  getMeeting(meetingId: number): Promise<MeetingResponse>;
  createMeeting(title: string, audioFile: File): Promise<MeetingResponse>;
  findTranscript(meetingId: number): Promise<TranscriptResponse | null>;
  findAudioFileUrl(meetingId: number): Promise<string | null>;
  getTasks(meetingId?: number): Promise<TaskResponse[]>;
  getProposals(): Promise<ProposalResponse[]>;
  approveProposal(proposalId: number): Promise<ProposalResponse>;
  rejectProposal(proposalId: number): Promise<ProposalResponse>;
  runReview(): Promise<ProposalResponse[]>;
}

// Demo data by default; start with VITE_USE_MOCKS=false to call the real gateway through /api.
export const isMockApi = import.meta.env.VITE_USE_MOCKS !== 'false';

export const api: Api = isMockApi ? mockApi : httpApi;
