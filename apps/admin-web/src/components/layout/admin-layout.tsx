'use client';

import { type AdminProfile } from '@fitness/contracts';
import { useRouter } from 'next/navigation';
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
import { type BreadcrumbNode } from './page-breadcrumbs';

interface AdminLayoutProps {
  children: ReactNode;
  breadcrumbs?: BreadcrumbNode[];
  admin?: AdminProfile | null;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

export function AdminLayout({
  children,
  breadcrumbs = [],
  admin,
  onLogout,
  isLoggingOut = false,
}: AdminLayoutProps) {
  const router = useRouter();
  const { commandOpen, setCommandOpen } = useUiStore();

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
      className="overflow-x-clip"
      style={
        {
          '--sidebar-width': '250px',
          '--sidebar-width-icon': '68px',
        } as CSSProperties
      }
    >
      <AppSidebar admin={admin} />
      <SidebarInset className="min-w-0 overflow-x-clip bg-background">
        <AppHeader
          breadcrumbs={breadcrumbs}
          admin={admin}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
        <div className="min-w-0 flex-1">{children}</div>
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
