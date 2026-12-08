'use client';

import { PanelLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';

export function MobileSidebarTrigger() {
  const { toggleSidebar } = useSidebar();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      className="h-9 w-9 md:hidden"
      aria-label="Open navigation menu"
    >
      <PanelLeft className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}
