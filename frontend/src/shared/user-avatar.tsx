import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { UserResponse } from '../core/models.ts';

const HUES = [268, 210, 160, 40, 330, 290, 110];

function initialsOf(displayName: string): string {
  const parts = displayName.trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Initials avatar with a stable colour per user; a dashed circle when there is no user (unassigned). */
export function UserAvatar({
  user,
  size = 'sm',
  className,
}: {
  user: UserResponse | undefined | null;
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}) {
  if (!user) {
    return (
      <Avatar size={size} className={cn('after:border-dashed after:border-muted-foreground/40', className)}>
        <AvatarFallback className="bg-transparent" />
      </Avatar>
    );
  }
  const hue = HUES[user.userId % HUES.length];
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback
        className="text-[0.65rem] font-semibold"
        style={{ background: `oklch(0.32 0.07 ${hue})`, color: `oklch(0.88 0.08 ${hue})` }}
      >
        {initialsOf(user.displayName)}
      </AvatarFallback>
    </Avatar>
  );
}

/** Avatar plus name; "Unassigned" in muted text for a missing owner. */
export function Person({ user, className }: { user: UserResponse | undefined | null; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 whitespace-nowrap',
        !user && 'text-muted-foreground',
        className,
      )}
    >
      <UserAvatar user={user} />
      {user?.displayName ?? 'Unassigned'}
    </span>
  );
}
