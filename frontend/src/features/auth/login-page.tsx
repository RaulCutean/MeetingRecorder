import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { isMockApi } from '../../core/api.ts';
import { useAuth } from '../../core/auth.tsx';
import { resetMockData } from '../../core/mock-api.ts';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState(isMockApi ? 'ana' : '');
  const [password, setPassword] = useState(isMockApi ? 'demo' : '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReset, setIsReset] = useState(false);

  if (user) {
    return <Navigate to="/meetings" replace />;
  }

  const returnPath = (location.state as { from?: string } | null)?.from ?? '/meetings';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await login(username, password);
      navigate(returnPath, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign in failed');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="crest login-crest" aria-hidden="true">
          ◆
        </div>
        <h1 className="wordmark">Meeting Recorder</h1>
        <p className="muted login-subtitle">Meetings, transcripts and tasks</p>
        <label className="field">
          <span>Username</span>
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
        {isMockApi && (
          <p className="hint">
            Demo data. Any user (ana, alex, sam, ioana, radu) with password “demo”.
            <br />
            <button
              type="button"
              className="link-button"
              onClick={() => {
                resetMockData();
                setIsReset(true);
              }}
            >
              {isReset ? 'Demo data reset' : 'Reset demo data'}
            </button>
          </p>
        )}
      </form>
    </div>
  );
}
