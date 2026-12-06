import { CheckSquare, LogOut, Mic, Sparkles, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { api } from '../core/api.ts';
import { useAuth } from '../core/auth.tsx';
import { useLoad, useProposalsChanged } from '../core/hooks.ts';
import { LogoMark } from './page.tsx';
import { UserAvatar } from './user-avatar.tsx';

function SideNavLink({ to, icon: Icon, children }: { to: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground',
          isActive && 'bg-sidebar-accent text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cn('size-4', isActive && 'text-primary')} />
          {children}
        </>
      )}
    </NavLink>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const proposals = useLoad(() => api.getProposals(), []);
  useProposalsChanged(proposals.reload);
  const pendingCount = proposals.data?.filter((proposal) => proposal.status === 'PENDING').length ?? 0;

  return (
    <div className="grid min-h-svh md:grid-cols-[15rem_1fr]">
      <aside className="flex items-center gap-2 border-b bg-sidebar px-3 py-2 md:sticky md:top-0 md:h-svh md:flex-col md:items-stretch md:gap-0 md:border-r md:border-b-0 md:py-4">
        <Link to="/meetings" className="flex items-center gap-2.5 px-2 font-semibold tracking-tight md:mb-7">
          <LogoMark />
          <span className="hidden md:inline">Meeting Recorder</span>
        </Link>

        <nav className="flex flex-1 gap-0.5 md:flex-col">
          <SideNavLink to="/meetings" icon={Mic}>
            Meetings
          </SideNavLink>
          <SideNavLink to="/tasks" icon={CheckSquare}>
            Tasks
          </SideNavLink>
          <SideNavLink to="/proposals" icon={Sparkles}>
            Proposals
            {pendingCount > 0 && (
              <span
                className="ml-auto min-w-5 rounded-full bg-primary/15 px-1.5 text-center text-xs leading-5 font-semibold text-primary"
                aria-label={`${pendingCount} pending`}
              >
                {pendingCount}
              </span>
            )}
          </SideNavLink>
        </nav>

        <div className="flex items-center gap-2.5 md:border-t md:px-1 md:pt-3">
          <UserAvatar user={user} size="default" />
          <div className="hidden min-w-0 flex-1 flex-col leading-tight md:flex">
            <span className="truncate text-sm font-medium">{user?.displayName}</span>
            <span className="text-xs text-muted-foreground capitalize">{user?.role.toLowerCase()}</span>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={logout} aria-label="Sign out">
                <LogOut />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Sign out</TooltipContent>
          </Tooltip>
        </div>
      </aside>

      <main className="min-w-0 bg-[radial-gradient(ellipse_70%_40%_at_60%_0%,color-mix(in_oklch,var(--primary)_7%,transparent),transparent_70%)]">
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-20 md:px-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
