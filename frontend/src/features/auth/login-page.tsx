import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isMockApi } from '../../core/api.ts';
import { useAuth } from '../../core/auth.tsx';
import { resetMockData } from '../../core/mock-api.ts';
import { ErrorMessage, LogoMark } from '../../shared/page.tsx';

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
    <div className="grid min-h-svh place-items-center bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_70%)] p-6">
      <Card className="w-full max-w-sm bg-card/80 shadow-2xl shadow-black/40 backdrop-blur">
        <CardHeader className="items-center text-center">
          <LogoMark className="mx-auto mb-3 size-12 rounded-xl" />
          <CardTitle className="text-xl font-semibold">Meeting Recorder</CardTitle>
          <CardDescription>Sign in to your workspace</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            {error && <ErrorMessage>{error}</ErrorMessage>}
            <Button type="submit" size="lg" className="mt-1 w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </CardContent>
        {isMockApi && (
          <CardFooter className="flex-col gap-1 border-t py-4 text-center text-xs text-muted-foreground">
            <p>Demo data. Any user (ana, alex, sam, ioana, radu) with password “demo”.</p>
            <Button
              type="button"
              variant="link"
              size="xs"
              onClick={() => {
                resetMockData();
                setIsReset(true);
              }}
            >
              {isReset ? 'Demo data reset' : 'Reset demo data'}
            </Button>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
