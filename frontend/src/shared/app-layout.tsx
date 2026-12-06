import { Link, NavLink, Outlet } from 'react-router';
import { api } from '../core/api.ts';
import { useAuth } from '../core/auth.tsx';
import { useLoad, useProposalsChanged } from '../core/hooks.ts';
import { Avatar } from './avatar.tsx';
import { LogOutIcon, MicIcon, SparkIcon, TasksIcon } from './icons.tsx';

export function AppLayout() {
  const { user, logout } = useAuth();
  const proposals = useLoad(() => api.getProposals(), []);
  useProposalsChanged(proposals.reload);
  const pendingCount = proposals.data?.filter((proposal) => proposal.status === 'PENDING').length ?? 0;

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/meetings" className="brand">
          <span className="logo-mark" aria-hidden="true" />
          Meeting Recorder
        </Link>

        <nav className="sidenav">
          <NavLink to="/meetings">
            <MicIcon />
            Meetings
          </NavLink>
          <NavLink to="/tasks">
            <TasksIcon />
            Tasks
          </NavLink>
          <NavLink to="/proposals">
            <SparkIcon />
            Proposals
            {pendingCount > 0 && (
              <span className="count" aria-label={`${pendingCount} pending`}>
                {pendingCount}
              </span>
            )}
          </NavLink>
        </nav>

        <div className="sidebar-user">
          <Avatar user={user} size={30} />
          <div className="sidebar-user-text">
            <span className="sidebar-user-name">{user?.displayName}</span>
            <span className="sidebar-user-role">{user?.role.toLowerCase()}</span>
          </div>
          <button type="button" className="icon-button" onClick={logout} aria-label="Sign out" title="Sign out">
            <LogOutIcon />
          </button>
        </div>
      </aside>

      <main className="content">
        <div className="container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
