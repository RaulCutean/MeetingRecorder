import { ArrowRight, Check, Inbox, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { api } from '../../core/api.ts';
import { formatDate, plural } from '../../core/dates.ts';
import { notifyProposalsChanged, useLoad } from '../../core/hooks.ts';
import type { ProposalResponse } from '../../core/models.ts';
import { useUsers } from '../../core/use-users.ts';
import { EmptyState, ErrorMessage, PageHeader, PulseDot, SectionTitle } from '../../shared/page.tsx';
import { OverdueBadge, StatusBadge } from '../../shared/status-badge.tsx';
import { Person } from '../../shared/user-avatar.tsx';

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

  function taskTitle(taskId: number): string {
    return tasksById.get(taskId)?.title ?? `Task ${taskId}`;
  }

  return (
    <>
      <PageHeader
        title="Proposals"
        description="The agent reviews overdue and unassigned tasks every week and suggests new owners. Nothing changes until someone approves."
        actions={
          <Button onClick={runReview} disabled={isReviewing}>
            <Sparkles />
            {isReviewing ? 'Agent reviewing…' : 'Run review now'}
          </Button>
        }
      />

      {isReviewing && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm">
          <PulseDot />
          Reading overdue tasks and owner workload…
        </div>
      )}
      {reviewResult && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <Sparkles className="size-4 text-primary" />
          {reviewResult}
        </div>
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}

      <section>
        <SectionTitle count={pendingProposals.length}>Pending</SectionTitle>
        {proposals.data && pendingProposals.length === 0 && (
          <EmptyState icon={<Inbox />}>
            No proposals are waiting. Run a review to let the agent check the tasks.
          </EmptyState>
        )}
        <div className="grid gap-3">
          {pendingProposals.map((proposal) => {
            const task = tasksById.get(proposal.taskId);
            const isDeciding = decidingProposalId === proposal.proposalId;
            return (
              <Card key={proposal.proposalId} className="transition-colors hover:ring-foreground/20">
                <CardContent className="grid gap-4">
                  <div className="flex flex-wrap items-center gap-2.5 text-base font-semibold">
                    {taskTitle(proposal.taskId)}
                    {task && <OverdueBadge dueDate={task.dueDate} isOpen={task.status === 'OPEN'} />}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <Person user={findUser(proposal.currentOwnerId)} className="text-muted-foreground" />
                    <ArrowRight className="size-4 text-muted-foreground" aria-label="to" />
                    <Person user={findUser(proposal.proposedOwnerId)} className="font-medium" />
                  </div>
                  <blockquote className="rounded-r-lg border-l-2 border-primary bg-muted/50 px-3.5 py-2.5 text-sm text-muted-foreground">
                    {proposal.reason}
                  </blockquote>
                </CardContent>
                <CardFooter className="justify-end gap-2">
                  <Button
                    variant="destructive"
                    disabled={isDeciding}
                    onClick={() => decide(proposal.proposalId, false)}
                  >
                    <X />
                    Reject
                  </Button>
                  <Button disabled={isDeciding} onClick={() => decide(proposal.proposalId, true)}>
                    <Check />
                    Approve
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      {decidedProposals.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Recently decided</SectionTitle>
          <Card className="gap-0 py-0">
            <ul className="divide-y">
              {decidedProposals.map((proposal) => (
                <li
                  key={proposal.proposalId}
                  className="grid items-center gap-2 px-4 py-3 text-sm md:grid-cols-[1fr_auto_6.5rem_6.5rem] md:gap-4"
                >
                  <span className="truncate font-medium">{taskTitle(proposal.taskId)}</span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    {findUser(proposal.currentOwnerId)?.displayName ?? 'Unassigned'}
                    <ArrowRight className="size-3.5" aria-label="to" />
                    {findUser(proposal.proposedOwnerId)?.displayName ?? 'Unassigned'}
                  </span>
                  <span className="text-muted-foreground">{formatDate(proposal.createdAt)}</span>
                  <span>
                    <StatusBadge status={proposal.status} />
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </>
  );
}
