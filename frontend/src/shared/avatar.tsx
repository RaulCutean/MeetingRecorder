import type { UserResponse } from '../core/models.ts';

const HUES = [250, 200, 160, 30, 330, 280, 100];

function initialsOf(displayName: string): string {
  const parts = displayName.trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Round initials avatar; a dashed placeholder when there is no user (unassigned). */
export function Avatar({ user, size = 24 }: { user: UserResponse | undefined | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (!user) {
    return <span className="avatar avatar-empty" style={style} aria-hidden="true" />;
  }
  const hue = HUES[user.userId % HUES.length];
  return (
    <span
      className="avatar"
      style={{ ...style, background: `hsl(${hue} 45% 22%)`, color: `hsl(${hue} 80% 78%)` }}
      aria-hidden="true"
    >
      {initialsOf(user.displayName)}
    </span>
  );
}

/** Avatar plus name, with "Unassigned" for a missing owner. */
export function Person({ user }: { user: UserResponse | undefined | null }) {
  return (
    <span className={`person${user ? '' : ' unassigned'}`}>
      <Avatar user={user} />
      {user?.displayName ?? 'Unassigned'}
    </span>
  );
}
