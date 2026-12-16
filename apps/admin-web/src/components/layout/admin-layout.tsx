'use client';

import { type AdminProfile } from '@fitness/contracts';
import { usePathname, useRouter } from 'next/navigation';
import { type CSSProperties, type ReactNode, useEffect } from 'react';

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { NAVIGATION_GROUPS } from '@/config/navigation.config';
import { useUiStore } from '@/stores/ui.store';

import { AppHeader } from './app-header';
import { AppSidebar } from './app-sidebar';
import { resolveRouteBreadcrumbs } from './breadcrumbs-resolver';
import { type BreadcrumbNode } from './page-breadcrumbs';

interface AdminLayoutProps {
  children: ReactNode;
  breadcrumbs?: BreadcrumbNode[];
  admin?: AdminProfile | null;
  defaultSidebarOpen?: boolean;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

export function AdminLayout({
  children,
  breadcrumbs,
  admin,
  defaultSidebarOpen = true,
  onLogout,
  isLoggingOut = false,
}: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { commandOpen, setCommandOpen, breadcrumbsOverride, breadcrumbsOverridePath } =
    useUiStore();

  const effectiveBreadcrumbs =
    breadcrumbs && breadcrumbs.length > 0
      ? breadcrumbs
      : breadcrumbsOverridePath === pathname && breadcrumbsOverride
        ? breadcrumbsOverride
        : resolveRouteBreadcrumbs(pathname);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(!commandOpen);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, setCommandOpen]);

  return (
    <SidebarProvider
      defaultOpen={defaultSidebarOpen}
      className="min-h-svh w-full overflow-x-hidden"
      style={
        {
          '--sidebar-width': '250px',
          '--sidebar-width-icon': '68px',
        } as CSSProperties
      }
    >
      <AppSidebar admin={admin} />
      <SidebarInset className="min-w-0 flex-1 overflow-x-hidden bg-background">
        <AppHeader
          breadcrumbs={effectiveBreadcrumbs}
          admin={admin}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
        <main className="min-w-0 flex-1 overflow-x-hidden">{children}</main>
      </SidebarInset>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Jump to module..." />
        <CommandList>
          <CommandEmpty>No available routes match your search.</CommandEmpty>
          {NAVIGATION_GROUPS.map((group) => {
            const enabledItems = group.items.filter((item) => item.enabled);
            if (enabledItems.length === 0) {
              return null;
            }
            return (
              <CommandGroup key={group.id} heading={group.label}>
                {enabledItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <CommandItem
                      key={item.id}
                      onSelect={() => {
                        setCommandOpen(false);
                        router.push(item.href);
                      }}
                    >
                      <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            );
          })}
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
