import { useMemo, useState } from 'react';
import { api } from '../../core/api.ts';
import { formatDate, plural } from '../../core/dates.ts';
import { notifyProposalsChanged, useLoad } from '../../core/hooks.ts';
import type { ProposalResponse } from '../../core/models.ts';
import { useUsers } from '../../core/use-users.ts';
import { Person } from '../../shared/avatar.tsx';
import { ArrowRightIcon, SparkIcon } from '../../shared/icons.tsx';
import { OverdueBadge, StatusBadge } from '../../shared/status-badge.tsx';

const DECIDED_SHOWN = 8;

export function ProposalsPage() {
  const { findUser } = useUsers();
  const proposals = useLoad(() => api.getProposals(), []);
  const tasks = useLoad(() => api.getTasks(), []);
  const tasksById = useMemo(
    () => new Map((tasks.data ?? []).map((task) => [task.taskId, task])),
    [tasks.data],
  );
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewResult, setReviewResult] = useState<string | null>(null);
  const [decidingProposalId, setDecidingProposalId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const newestFirst = (first: ProposalResponse, second: ProposalResponse) =>
    second.createdAt.localeCompare(first.createdAt);
  const pendingProposals = (proposals.data ?? []).filter((proposal) => proposal.status === 'PENDING');
  const decidedProposals = (proposals.data ?? [])
    .filter((proposal) => proposal.status !== 'PENDING')
    .sort(newestFirst)
    .slice(0, DECIDED_SHOWN);

  function refresh(): void {
    proposals.reload();
    tasks.reload();
    notifyProposalsChanged();
  }

  async function runReview(): Promise<void> {
    setIsReviewing(true);
    setReviewResult(null);
    setError(null);
    try {
      const createdProposals = await api.runReview();
      setReviewResult(
        createdProposals.length > 0
          ? `The agent made ${plural(createdProposals.length, 'new proposal')}.`
          : 'The agent found nothing new to reassign.',
      );
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The review failed');
    } finally {
      setIsReviewing(false);
    }
  }

  async function decide(proposalId: number, isApproved: boolean): Promise<void> {
    setDecidingProposalId(proposalId);
    setError(null);
    try {
      await (isApproved ? api.approveProposal(proposalId) : api.rejectProposal(proposalId));
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The decision was not saved');
    } finally {
      setDecidingProposalId(null);
    }
  }

  function ownerName(ownerId: number | null): string {
    return findUser(ownerId)?.displayName ?? 'Unassigned';
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Proposals</h1>
          <p className="page-subtitle">
            The agent reviews overdue and unassigned tasks weekly and suggests new owners. Nothing changes until
            someone approves.
          </p>
        </div>
        <button className="button" type="button" onClick={runReview} disabled={isReviewing}>
          <SparkIcon />
          {isReviewing ? 'Agent reviewing…' : 'Run review now'}
        </button>
      </header>
      {isReviewing && (
        <div className="notice processing">
          <span className="pulse" aria-hidden="true" />
          <span>Reading overdue tasks and owner workload…</span>
        </div>
      )}
      {reviewResult && <div className="notice">{reviewResult}</div>}
      {error && <p className="error">{error}</p>}

      <section className="section">
        <h2>
          Pending
          <span className="muted section-count">{pendingProposals.length}</span>
        </h2>
        {proposals.data && pendingProposals.length === 0 && (
          <p className="empty">No proposals are waiting. Run a review to let the agent check the tasks.</p>
        )}
        <div className="proposals">
          {pendingProposals.map((proposal) => {
            const task = tasksById.get(proposal.taskId);
            const isDeciding = decidingProposalId === proposal.proposalId;
            return (
              <article key={proposal.proposalId} className="proposal">
                <div className="proposal-task">
                  {task?.title ?? `Task ${proposal.taskId}`}
                  {task && <OverdueBadge dueDate={task.dueDate} isOpen={task.status === 'OPEN'} />}
                </div>
                <div className="proposal-change">
                  <Person user={findUser(proposal.currentOwnerId)} />
                  <span className="arrow" aria-label="to">
                    <ArrowRightIcon size={14} />
                  </span>
                  <Person user={findUser(proposal.proposedOwnerId)} />
                </div>
                <blockquote className="proposal-reason">{proposal.reason}</blockquote>
                <div className="proposal-actions">
                  <button
                    type="button"
                    className="button button-danger"
                    disabled={isDeciding}
                    onClick={() => decide(proposal.proposalId, false)}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="button"
                    disabled={isDeciding}
                    onClick={() => decide(proposal.proposalId, true)}
                  >
                    Approve
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {decidedProposals.length > 0 && (
        <section className="section">
          <h2>Recently decided</h2>
          <ul className="list">
            {decidedProposals.map((proposal) => (
              <li key={proposal.proposalId} className="list-row decided-row">
                <span className="list-title">{tasksById.get(proposal.taskId)?.title ?? `Task ${proposal.taskId}`}</span>
                <span className="muted">
                  {ownerName(proposal.currentOwnerId)} → {ownerName(proposal.proposedOwnerId)}
                </span>
                <span className="muted">{formatDate(proposal.createdAt)}</span>
                <StatusBadge status={proposal.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
