'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Badge } from '@/components/ui/badge';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { type NavigationGroup } from '@/config/navigation.config';

interface SidebarNavigationProps {
  groups: NavigationGroup[];
  showPlannedModules?: boolean;
}

export function SidebarNavigation({ groups, showPlannedModules = false }: SidebarNavigationProps) {
  const pathname = usePathname();

  return (
    <>
      {groups.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.hidden && (showPlannedModules || item.enabled),
        );

        if (visibleItems.length === 0) {
          return null;
        }

        return (
          <SidebarGroup key={group.id}>
            <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

                  if (!item.enabled) {
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          disabled
                          tooltip={`${item.label} (Upcoming module)`}
                          className="cursor-not-allowed opacity-50"
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }

                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                        <Link href={item.href}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          <span>{item.label}</span>
                          {item.badge ? (
                            <Badge variant="secondary" className="ml-auto px-1.5 py-0 text-[10px]">
                              {item.badge}
                            </Badge>
                          ) : null}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        );
      })}
    </>
  );
}
