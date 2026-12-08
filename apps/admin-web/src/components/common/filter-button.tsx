'use client';

import { Filter } from 'lucide-react';
import { type ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface FilterButtonProps {
  label?: string;
  activeCount?: number;
  children: ReactNode;
}

export function FilterButton({ label = 'Filters', activeCount = 0, children }: FilterButtonProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-9 gap-2">
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{label}</span>
          {activeCount > 0 ? (
            <Badge variant="secondary" className="rounded-full px-1.5 py-0 text-[11px]">
              {activeCount}
            </Badge>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3">
        {children}
      </PopoverContent>
    </Popover>
  );
}
