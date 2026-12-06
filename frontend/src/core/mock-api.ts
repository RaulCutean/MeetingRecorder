import type { Api } from './api.ts';
import { addDays, countDaysOverdue, daysAgoInstant, plural, todayIsoDate } from './dates.ts';
import type {
  MeetingResponse,
  ProposalResponse,
  TaskResponse,
  TranscriptResponse,
  UserResponse,
} from './models.ts';
import { findSessionUser } from './session.ts';

// In-browser stand-in for the backend, used until the services have endpoints. It plays the README event
// flow: an upload is PROCESSING for a few seconds, then READY with a transcript and extracted tasks; "Run
// review now" plays the agent and creates PENDING proposals. State survives page reloads (localStorage).

const STORE_KEY = 'meeting-recorder.mock-store.v1';
const PROCESSING_MS = 8000;
const DEMO_PASSWORD = 'demo';
/** An owner with at least this many overdue tasks counts as overloaded. */
const OVERLOADED_OVERDUE_COUNT = 3;
/** Only tasks at least this many days overdue are moved away from an overloaded owner. */
const STALE_OVERDUE_DAYS = 5;

interface PendingTranscription {
  meetingId: number;
  readyAt: number;
  createdById: number;
}

interface MockStore {
  users: UserResponse[];
  meetings: MeetingResponse[];
  transcripts: TranscriptResponse[];
  tasks: TaskResponse[];
  proposals: ProposalResponse[];
  pendingTranscriptions: PendingTranscription[];
  nextId: number;
}

interface Workload {
  openCount: number;
  overdueCount: number;
}

/** Audio of meetings uploaded in this tab; object URLs don't survive a reload. */
const audioFileUrls = new Map<number, string>();

/** Simulated latency: reads answer at once, writes and the agent review wait a little so loading states show. */
function pause(ms: number): Promise<void> {
  return ms === 0 ? Promise.resolve() : new Promise((resolve) => window.setTimeout(resolve, ms));
}

function copy<T>(value: T): T {
  return structuredClone(value);
}

function createSeedStore(): MockStore {
  const today = todayIsoDate();
  const users: UserResponse[] = [
    { userId: 1, username: 'ana', displayName: 'Ana Popescu', role: 'MANAGER' },
    { userId: 2, username: 'alex', displayName: 'Alex Marin', role: 'MEMBER' },
    { userId: 3, username: 'sam', displayName: 'Sam Dumitru', role: 'MEMBER' },
    { userId: 4, username: 'ioana', displayName: 'Ioana Stan', role: 'MEMBER' },
    { userId: 5, username: 'radu', displayName: 'Radu Enache', role: 'MEMBER' },
  ];
  const meetings: MeetingResponse[] = [
    { meetingId: 101, title: 'Sprint planning, week 9', status: 'READY', createdAt: daysAgoInstant(14) },
    { meetingId: 102, title: 'Quarterly budget review', status: 'READY', createdAt: daysAgoInstant(10) },
    { meetingId: 103, title: 'Client kickoff: Riverside Library', status: 'READY', createdAt: daysAgoInstant(6) },
  ];
  const transcripts: TranscriptResponse[] = [
    {
      meetingId: 101,
      createdAt: daysAgoInstant(14),
      content: [
        '[00:00] Ana Popescu: Good morning. Let us go through the plan for week nine.',
        '[00:35] Alex Marin: I will set up the CI pipeline and write the API contracts for meetings.',
        '[01:20] Sam Dumitru: I can draft the onboarding guide for the new people joining next month.',
        '[02:05] Alex Marin: There is also the login redirect bug. I will take that as well.',
        '[02:40] Ana Popescu: That is a lot for one person, Alex. Let us check in on it next week.',
      ].join('\n'),
    },
    {
      meetingId: 102,
      createdAt: daysAgoInstant(10),
      content: [
        '[00:00] Ana Popescu: The purpose today is the quarterly budget.',
        '[00:48] Alex Marin: I will send the budget draft by the end of the week and update the cost spreadsheet.',
        '[01:30] Ioana Stan: I will review the travel expenses.',
        '[02:10] Ana Popescu: Someone also needs to collect quotes from the vendors. Any volunteers?',
        '[02:25] Radu Enache: We can decide that later.',
      ].join('\n'),
    },
    {
      meetingId: 103,
      createdAt: daysAgoInstant(6),
      content: [
        '[00:00] Ana Popescu: Welcome, and thank you to the Riverside Library team for joining.',
        '[01:05] Radu Enache: I prepared the kickoff slides; they are in the shared folder.',
        '[02:30] Alex Marin: I will write the requirements summary and share the meeting notes.',
        '[03:10] Ana Popescu: We should also schedule a follow-up with the library staff.',
      ].join('\n'),
    },
  ];
  const task = (
    taskId: number,
    meetingId: number,
    title: string,
    ownerId: number | null,
    dueInDays: number,
    status: TaskResponse['status'] = 'OPEN',
  ): TaskResponse => ({
    taskId,
    meetingId,
    title,
    ownerId,
    dueDate: addDays(today, dueInDays),
    status,
    createdAt: meetings.find((meeting) => meeting.meetingId === meetingId)!.createdAt,
  });
  const tasks: TaskResponse[] = [
    task(201, 101, 'Set up the CI pipeline', 2, -9),
    task(202, 101, 'Write the API contracts for meetings', 2, -7),
    task(203, 101, 'Draft the onboarding guide', 3, 5),
    task(204, 101, 'Fix the login redirect bug', 2, -4),
    task(205, 102, 'Send the budget draft', 2, -9),
    task(206, 102, 'Collect vendor quotes', null, -3),
    task(207, 102, 'Review travel expenses', 4, 2),
    task(208, 102, 'Update the cost spreadsheet', 2, -2),
    task(209, 103, 'Prepare the kickoff slides', 5, -6, 'DONE'),
    task(210, 103, 'Schedule a follow-up with the library staff', null, 3),
    task(211, 103, 'Write the requirements summary', 2, -1),
    task(212, 103, 'Share the meeting notes', 2, -5),
  ];
  return {
    users,
    meetings,
    transcripts,
    tasks,
    proposals: [],
    pendingTranscriptions: [],
    nextId: 1000,
  };
}

function loadStore(): MockStore {
  const storedStore = localStorage.getItem(STORE_KEY);
  const store = storedStore ? (JSON.parse(storedStore) as MockStore) : createSeedStore();
  completeTranscriptions(store);
  return store;
}

function saveStore(store: MockStore): void {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

export function resetMockData(): void {
  localStorage.removeItem(STORE_KEY);
}

/** Plays the Python worker: once the processing time has passed, the meeting gets its transcript and tasks. */
function completeTranscriptions(store: MockStore): void {
  const now = Date.now();
  const due = store.pendingTranscriptions.filter((pending) => pending.readyAt <= now);
  if (due.length === 0) {
    return;
  }
  const today = todayIsoDate();
  for (const pending of due) {
    const meeting = store.meetings.find((candidate) => candidate.meetingId === pending.meetingId);
    if (!meeting) {
      continue;
    }
    const creator = store.users.find((user) => user.userId === pending.createdById) ?? store.users[0];
    const createdAt = new Date(pending.readyAt).toISOString();
    meeting.status = 'READY';
    store.transcripts.push({
      meetingId: meeting.meetingId,
      createdAt,
      content: [
        `[00:00] ${creator.displayName}: Thanks for joining. Let us go through the open points for "${meeting.title}".`,
        '[00:42] Sam Dumitru: The main decisions are agreed. I can update the project plan with them this week.',
        `[01:15] ${creator.displayName}: Good. I will circulate the notes from today in the next two days.`,
        '[01:38] Alex Marin: We should also book a follow-up meeting, but I am not sure who has time.',
        `[02:05] ${creator.displayName}: Let us leave that open for now and assign it later.`,
      ].join('\n'),
    });
    const newTask = (title: string, ownerId: number | null, dueInDays: number): TaskResponse => ({
      taskId: store.nextId++,
      meetingId: meeting.meetingId,
      title,
      ownerId,
      dueDate: addDays(today, dueInDays),
      status: 'OPEN',
      createdAt,
    });
    store.tasks.push(
      newTask('Update the project plan with the decisions', 3, 5),
      newTask('Circulate the meeting notes', creator.userId, 2),
      newTask('Book a follow-up meeting', null, 7),
    );
  }
  store.pendingTranscriptions = store.pendingTranscriptions.filter((pending) => pending.readyAt > now);
  saveStore(store);
}

function getMeetingFrom(store: MockStore, meetingId: number): MeetingResponse {
  const meeting = store.meetings.find((candidate) => candidate.meetingId === meetingId);
  if (!meeting) {
    throw new Error('Meeting not found');
  }
  return meeting;
}

function calculateWorkloads(store: MockStore, members: UserResponse[]): Map<number, Workload> {
  const workloads = new Map(members.map((member) => [member.userId, { openCount: 0, overdueCount: 0 }]));
  for (const task of store.tasks) {
    const workload = task.ownerId === null ? undefined : workloads.get(task.ownerId);
    if (task.status === 'OPEN' && workload) {
      workload.openCount++;
      if (countDaysOverdue(task.dueDate) > 0) {
        workload.overdueCount++;
      }
    }
  }
  return workloads;
}

function describeWorkload(workload: Workload): string {
  const overdue = workload.overdueCount === 0 ? 'none overdue' : `${workload.overdueCount} overdue`;
  return `${plural(workload.openCount, 'open task')}, ${overdue}`;
}

function decideProposal(proposalId: number, status: 'APPROVED' | 'REJECTED'): ProposalResponse {
  const store = loadStore();
  const proposal = store.proposals.find((candidate) => candidate.proposalId === proposalId);
  if (!proposal || proposal.status !== 'PENDING') {
    throw new Error('This proposal is no longer pending');
  }
  proposal.status = status;
  if (status === 'APPROVED') {
    const task = store.tasks.find((candidate) => candidate.taskId === proposal.taskId);
    if (task) {
      task.ownerId = proposal.proposedOwnerId;
    }
  }
  saveStore(store);
  return copy(proposal);
}

export const mockApi: Api = {
  async login({ username, password }) {
    await pause(200);
    const user = loadStore().users.find((candidate) => candidate.username === username.trim().toLowerCase());
    if (!user || password !== DEMO_PASSWORD) {
      throw new Error('Wrong username or password');
    }
    return { token: `mock-token-${user.userId}`, user: copy(user) };
  },

  async getUsers() {
    await pause(0);
    return copy(loadStore().users);
  },

  async getMeetings(query) {
    await pause(0);
    const store = loadStore();
    const words = (query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const meetings = store.meetings.filter((meeting) => {
      const transcript = store.transcripts.find((candidate) => candidate.meetingId === meeting.meetingId);
      const searchable = `${meeting.title} ${transcript?.content ?? ''}`.toLowerCase();
      return words.every((word) => searchable.includes(word));
    });
    return copy(meetings.sort((first, second) => second.createdAt.localeCompare(first.createdAt)));
  },

  async getMeeting(meetingId) {
    await pause(0);
    return copy(getMeetingFrom(loadStore(), meetingId));
  },

  async createMeeting(title, audioFile) {
    await pause(500);
    const store = loadStore();
    const meeting: MeetingResponse = {
      meetingId: store.nextId++,
      title,
      status: 'PROCESSING',
      createdAt: new Date().toISOString(),
    };
    store.meetings.push(meeting);
    store.pendingTranscriptions.push({
      meetingId: meeting.meetingId,
      readyAt: Date.now() + PROCESSING_MS,
      createdById: findSessionUser()?.userId ?? store.users[0].userId,
    });
    saveStore(store);
    audioFileUrls.set(meeting.meetingId, URL.createObjectURL(audioFile));
    return copy(meeting);
  },

  async findTranscript(meetingId) {
    await pause(0);
    const transcript = loadStore().transcripts.find((candidate) => candidate.meetingId === meetingId);
    return transcript ? copy(transcript) : null;
  },

  async findAudioFileUrl(meetingId) {
    return audioFileUrls.get(meetingId) ?? null;
  },

  async getTasks(meetingId) {
    await pause(0);
    const tasks = loadStore().tasks.filter(
      (task) => meetingId === undefined || task.meetingId === meetingId,
    );
    return copy(tasks);
  },

  async getProposals() {
    await pause(0);
    return copy(loadStore().proposals);
  },

  async approveProposal(proposalId) {
    await pause(150);
    return decideProposal(proposalId, 'APPROVED');
  },

  async rejectProposal(proposalId) {
    await pause(150);
    return decideProposal(proposalId, 'REJECTED');
  },

  /** Plays one agent run: get_overdue_items, get_owner_workload, then propose_assignment per task. */
  async runReview() {
    await pause(1200);
    const store = loadStore();
    const members = store.users.filter((user) => user.role === 'MEMBER');
    const currentWorkloads = calculateWorkloads(store, members);
    // Updated as proposals are made, so the agent spreads tasks instead of piling them on one person.
    const plannedWorkloads = calculateWorkloads(store, members);
    const tasksWithPendingProposal = new Set(
      store.proposals.filter((proposal) => proposal.status === 'PENDING').map((proposal) => proposal.taskId),
    );
    const candidates = store.tasks
      .filter((task) => task.status === 'OPEN' && !tasksWithPendingProposal.has(task.taskId))
      .filter((task) => {
        if (task.ownerId === null) {
          return true;
        }
        const ownerWorkload = currentWorkloads.get(task.ownerId);
        return (
          ownerWorkload !== undefined &&
          ownerWorkload.overdueCount >= OVERLOADED_OVERDUE_COUNT &&
          countDaysOverdue(task.dueDate) >= STALE_OVERDUE_DAYS
        );
      })
      .sort((first, second) => countDaysOverdue(second.dueDate) - countDaysOverdue(first.dueDate));

    const createdProposals: ProposalResponse[] = [];
    for (const task of candidates) {
      const teammate = members
        .filter((member) => member.userId !== task.ownerId)
        .sort((first, second) => {
          const firstWorkload = plannedWorkloads.get(first.userId)!;
          const secondWorkload = plannedWorkloads.get(second.userId)!;
          return (
            firstWorkload.overdueCount - secondWorkload.overdueCount ||
            firstWorkload.openCount - secondWorkload.openCount
          );
        })[0];
      if (!teammate) {
        continue;
      }
      const teammateWorkload = currentWorkloads.get(teammate.userId)!;
      const daysOverdue = countDaysOverdue(task.dueDate);
      const owner = store.users.find((user) => user.userId === task.ownerId);
      let reason: string;
      if (owner) {
        const ownerOverdueCount = currentWorkloads.get(owner.userId)!.overdueCount;
        const teammateOverdue =
          teammateWorkload.overdueCount === 0 ? 'none' : String(teammateWorkload.overdueCount);
        reason =
          `'${task.title}' is ${plural(daysOverdue, 'day')} overdue. ${owner.displayName} has ` +
          `${plural(ownerOverdueCount, 'overdue task')}, and ${teammate.displayName} has ${teammateOverdue}.`;
      } else {
        const overdue = daysOverdue > 0 ? ` and is ${plural(daysOverdue, 'day')} overdue` : '';
        reason =
          `'${task.title}' has no owner${overdue}. ${teammate.displayName} has spare capacity: ` +
          `${describeWorkload(teammateWorkload)}.`;
      }
      const proposal: ProposalResponse = {
        proposalId: store.nextId++,
        taskId: task.taskId,
        currentOwnerId: task.ownerId,
        proposedOwnerId: teammate.userId,
        reason,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      store.proposals.push(proposal);
      createdProposals.push(proposal);

      const plannedTeammateWorkload = plannedWorkloads.get(teammate.userId)!;
      plannedTeammateWorkload.openCount++;
      if (daysOverdue > 0) {
        plannedTeammateWorkload.overdueCount++;
      }
    }
    saveStore(store);
    return copy(createdProposals);
  },
};
