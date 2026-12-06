import { Link, NavLink, Outlet } from 'react-router';
import { api } from '../core/api.ts';
import { useAuth } from '../core/auth.tsx';
import { useLoad, useProposalsChanged } from '../core/hooks.ts';

export function AppLayout() {
  const { user, logout } = useAuth();
  const proposals = useLoad(() => api.getProposals(), []);
  useProposalsChanged(proposals.reload);
  const pendingCount = proposals.data?.filter((proposal) => proposal.status === 'PENDING').length ?? 0;

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/meetings" className="brand">
            <span className="crest" aria-hidden="true">
              ◆
            </span>
            Meeting Recorder
          </Link>
          <nav className="topnav">
            <NavLink to="/meetings">Meetings</NavLink>
            <NavLink to="/tasks">Tasks</NavLink>
            <NavLink to="/proposals">
              Proposals
              {pendingCount > 0 && (
                <span className="count" aria-label={`${pendingCount} pending`}>
                  {pendingCount}
                </span>
              )}
            </NavLink>
          </nav>
          <div className="topbar-user">
            <span>{user?.displayName}</span>
            <button type="button" className="link-button" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
