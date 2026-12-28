'use client';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
} from '@/components/ui/menubar';
import { NavRouteItem } from './NavItems';
import {
  navGroups,
  standaloneNavItems,
  visibleNavGroups,
  visibleNavItems,
  type RouteNavItem,
} from './navConfig';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { UserMenu } from '../auth/UserMenu';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';

const isActive = (pathname: string, item: RouteNavItem) =>
  item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);

/** A group trigger is active when any child route is. */
const isGroupActive = (pathname: string, items: RouteNavItem[]) =>
  items.some((item) => isActive(pathname, item));

export const DesktopNavigation = () => {
  const pathname = usePathname();
  // Render the full nav until Clerk resolves; the filter settles in one pass.
  const { isLoaded, isSignedIn } = useCurrentUser();
  const signedIn = !isLoaded || isSignedIn;

  return (
    <Menubar
      title="navigation"
      className="bg-background/80 fixed top-0 z-10 hidden w-full items-center justify-between rounded-none p-4 backdrop-blur-lg sm:flex"
    >
      {/* LEFT: logo */}
      <div className="z-10 flex items-center">
        <Image className="dark:invert" src="/b.svg" alt="Breeze" width={30} height={30} />
      </div>

      {/* CENTER: standalone links + grouped dropdowns */}
      <div className="z-10 flex items-center gap-1">
        {visibleNavItems(standaloneNavItems, signedIn).map((item) => (
          <NavRouteItem
            key={item.label}
            label={item.label}
            to={item.to}
            title={item.title}
            icon={item.icon}
          />
        ))}
        {visibleNavGroups(navGroups, signedIn).map((group) => {
          const active = isGroupActive(pathname, group.items);
          return (
            <MenubarMenu key={group.label}>
              <MenubarTrigger
                title={group.title}
                className={cn(
                  'cursor-pointer rounded-md px-3 py-1.5 text-sm',
                  active && 'bg-primary text-primary-foreground',
                )}
              >
                <group.icon className="h-4 w-4" />
                {group.label}
                <ChevronDown className="h-3 w-3 opacity-60" />
              </MenubarTrigger>
              <MenubarContent className="space-y-1 p-1.5">
                {group.items.map((item) => (
                  <MenubarItem asChild key={item.label}>
                    <Link
                      href={item.to}
                      title={item.title}
                      aria-current={isActive(pathname, item) ? 'page' : undefined}
                      className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm"
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </MenubarItem>
                ))}
              </MenubarContent>
            </MenubarMenu>
          );
        })}
      </div>

      {/* RIGHT: user menu */}
      <div className="z-10 flex items-center gap-2">
        <UserMenu />
      </div>
    </Menubar>
  );
};
