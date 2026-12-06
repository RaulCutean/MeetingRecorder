// Mirrors the backend DTOs. The contracts aren't agreed yet (no contracts/ folder), so these are the
// frontend's proposal: keep names and fields in sync with the backend once its DTOs exist.

export type Role = 'MEMBER' | 'MANAGER';
export type MeetingStatus = 'PROCESSING' | 'READY';
export type TaskStatus = 'OPEN' | 'DONE';
export type ProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserResponse {
  userId: number;
  username: string;
  displayName: string;
  role: Role;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
}

export interface MeetingResponse {
  meetingId: number;
  title: string;
  status: MeetingStatus;
  createdAt: string;
}

export interface TranscriptResponse {
  meetingId: number;
  content: string;
  createdAt: string;
}

export interface TaskResponse {
  taskId: number;
  meetingId: number;
  title: string;
  ownerId: number | null;
  dueDate: string | null;
  status: TaskStatus;
  createdAt: string;
}

export interface ProposalResponse {
  proposalId: number;
  taskId: number;
  currentOwnerId: number | null;
  proposedOwnerId: number;
  reason: string;
  status: ProposalStatus;
  createdAt: string;
}
