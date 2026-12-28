'use client';
import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  routeNavItems,
  visibleMobileMoreGroups,
  visibleNavItems,
  mobileMoreGroups,
} from './navConfig';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { UserMenu } from '../auth/UserMenu';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';

export const MobileNavigation = () => {
  const pathname = usePathname();
  // Render the full nav until Clerk resolves; the filter settles in one pass.
  const { isLoaded, isSignedIn } = useCurrentUser();
  const signedIn = !isLoaded || isSignedIn;

  // Bottom tab bar shows four core destinations; the rest live under "More".
  const tabs = visibleNavItems(routeNavItems, signedIn);
  const moreGroups = visibleMobileMoreGroups(mobileMoreGroups, signedIn);
  const more = moreGroups.flatMap((group) => group.items);

  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to));

  return (
    <>
      {/* Top bar — logo + auth only */}
      <div className="bg-background/80 fixed top-0 z-10 flex w-full items-center justify-between px-4 py-2 backdrop-blur-lg sm:hidden">
        <Image className="dark:invert" src="/b.svg" alt="Breeze" width={36} height={36} />
        <UserMenu />
      </div>

      {/* Bottom tab bar */}
      <nav className="bg-background/90 fixed bottom-0 z-10 flex w-full items-center justify-around border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-lg sm:hidden">
        {tabs.map((tab) => {
          const active = isActive(tab.to);
          return (
            <Link
              key={tab.label}
              href={tab.to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-1 flex-col items-center gap-0.5 py-2 text-xs transition-colors',
                active ? 'text-primary font-medium' : 'text-muted-foreground',
              )}
            >
              <div
                className={cn(
                  'flex size-8 items-center justify-center rounded-full transition-colors',
                  active && 'bg-primary text-primary-foreground',
                )}
              >
                <tab.icon className="h-5 w-5" aria-hidden />
              </div>
              {tab.label}
            </Link>
          );
        })}

        {/* More — remaining routes, grouped */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                'flex flex-1 flex-col items-center gap-0.5 py-2 text-xs transition-colors',
                more.some((item) => isActive(item.to))
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground',
              )}
            >
              <div
                className={cn(
                  'flex size-8 items-center justify-center rounded-full transition-colors',
                  more.some((item) => isActive(item.to)) && 'bg-primary text-primary-foreground',
                )}
              >
                <MoreHorizontal className="h-5 w-5" aria-hidden />
              </div>
              More
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="mb-2 w-56 sm:hidden">
            {moreGroups.map((group, groupIndex) => (
              <Fragment key={group.label}>
                {groupIndex > 0 ? <DropdownMenuSeparator /> : null}
                <DropdownMenuLabel className="text-muted-foreground text-xs font-medium">
                  {group.label}
                </DropdownMenuLabel>
                {group.items.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <DropdownMenuItem key={item.label} asChild>
                      <Link
                        href={item.to}
                        title={item.title}
                        aria-current={active ? 'page' : undefined}
                        className={cn('flex items-center gap-2', active && 'text-primary')}
                      >
                        <item.icon className="h-4 w-4" aria-hidden />
                        {item.label}
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
    </>
  );
};
