'use client';

import { type AdminProfile } from '@fitness/contracts';
import { Bell, LogOut, Search, Shield, UserCircle2 } from 'lucide-react';
import Link from 'next/link';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ROUTES } from '@/config/routes.config';
import { useUiStore } from '@/stores/ui.store';

import { MobileSidebarTrigger } from './mobile-sidebar';
import { type BreadcrumbNode, PageBreadcrumbs } from './page-breadcrumbs';
import { ThemeToggle } from './theme-toggle';

interface AppHeaderProps {
  breadcrumbs?: BreadcrumbNode[];
  admin?: AdminProfile | null;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

function getInitials(admin?: AdminProfile | null): string {
  if (!admin) {
    return 'AD';
  }
  const first = admin.firstName.trim().charAt(0).toUpperCase();
  const last = admin.lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || 'AD';
}

export function AppHeader({
  breadcrumbs = [],
  admin,
  onLogout,
  isLoggingOut = false,
}: AppHeaderProps) {
  const setCommandOpen = useUiStore((state) => state.setCommandOpen);

  const fullName = admin ? `${admin.firstName} ${admin.lastName}` : 'Administrator';

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full min-w-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-4 backdrop-blur-xs">
      <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden">
        <MobileSidebarTrigger />
        <SidebarTrigger className="hidden md:inline-flex" />
        <div className="min-w-0 truncate">
          <PageBreadcrumbs items={breadcrumbs} />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCommandOpen(true)}
          className="h-9 gap-2 px-3 text-xs text-muted-foreground"
          aria-label="Open quick navigation search"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Quick jump...</span>
          <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium sm:inline">
            Ctrl K
          </kbd>
        </Button>

        <ThemeToggle />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          aria-label="Notifications (coming in future phase)"
          disabled
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 gap-2 pl-1.5 pr-2"
              aria-label="Administrator profile menu"
            >
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
                  {getInitials(admin)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-[140px] truncate text-xs font-medium md:inline">
                {fullName}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="space-y-1 font-normal">
              <div className="flex items-center gap-2">
                <UserCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <p className="truncate text-xs font-semibold text-foreground">{fullName}</p>
              </div>
              {admin?.email ? (
                <p className="truncate pl-6 text-[11px] text-muted-foreground">{admin.email}</p>
              ) : null}
              <p className="pl-6 text-[11px] font-medium text-muted-foreground">
                Role: Super Admin
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={ROUTES.ACCOUNT_SECURITY} className="flex items-center gap-2">
                <Shield className="h-4 w-4" aria-hidden="true" />
                <span>Account security</span>
              </Link>
            </DropdownMenuItem>
            {onLogout ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={isLoggingOut}
                  onClick={onLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                  <span>{isLoggingOut ? 'Signing out...' : 'Logout'}</span>
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
