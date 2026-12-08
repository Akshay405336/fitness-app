import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: ReactNode;
  className?: string;
}

export function StatCard({ title, value, subtitle, icon: Icon, badge, className }: StatCardProps) {
  return (
    <Card className={cn('rounded-[10px] border-border shadow-xs', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground">{title}</CardTitle>
        {Icon ? (
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-[28px] font-semibold leading-tight tracking-tight text-foreground">
            {value}
          </div>
          {badge}
        </div>
        {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
      </CardContent>
    </Card>
  );
}
