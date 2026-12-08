'use client';

import { type AdminProfile } from '@fitness/contracts';
import { Dumbbell } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Sidebar, SidebarContent, SidebarHeader, SidebarRail } from '@/components/ui/sidebar';
import { Switch } from '@/components/ui/switch';
import { appConfig } from '@/config/app.config';
import { NAVIGATION_GROUPS } from '@/config/navigation.config';
import { ROUTES } from '@/config/routes.config';

import { SidebarFooter } from './sidebar-footer';
import { SidebarNavigation } from './sidebar-navigation';

interface AppSidebarProps {
  admin?: AdminProfile | null;
}

export function AppSidebar({ admin }: AppSidebarProps) {
  const [showPlanned, setShowPlanned] = useState(false);

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <Link href={ROUTES.DASHBOARD} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Dumbbell className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
              {appConfig.name}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">Admin Console</p>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-1 py-2">
        <SidebarNavigation groups={NAVIGATION_GROUPS} showPlannedModules={showPlanned} />
        <div className="mt-auto px-3 py-2 group-data-[collapsible=icon]:hidden">
          <label className="flex cursor-pointer items-center justify-between rounded-md border border-sidebar-border px-2.5 py-2 text-xs text-muted-foreground">
            <span>Show roadmap items</span>
            <Switch
              checked={showPlanned}
              onCheckedChange={setShowPlanned}
              aria-label="Toggle upcoming roadmap navigation items"
            />
          </label>
        </div>
      </SidebarContent>

      <SidebarFooter admin={admin} />
      <SidebarRail />
    </Sidebar>
  );
}
