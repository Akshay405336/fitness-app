import { type AdminProfile } from '@fitness/contracts';
import { ShieldCheck } from 'lucide-react';

import { SidebarFooter as UiSidebarFooter } from '@/components/ui/sidebar';

interface SidebarFooterProps {
  admin?: AdminProfile | null;
}

export function SidebarFooter({ admin }: SidebarFooterProps) {
  return (
    <UiSidebarFooter className="border-t border-sidebar-border p-3">
      <div className="flex items-center gap-2.5 rounded-lg bg-muted/60 px-2.5 py-2 text-xs text-muted-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 group-data-[collapsible=icon]:hidden">
          <p className="truncate font-medium text-foreground">
            {admin ? `${admin.firstName} ${admin.lastName}` : 'Super Admin'}
          </p>
          <p className="truncate text-[11px]">Authenticated session</p>
        </div>
      </div>
    </UiSidebarFooter>
  );
}
