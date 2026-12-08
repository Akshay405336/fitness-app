import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface TextTruncateProps {
  text: string;
  className?: string;
}

export function TextTruncate({ text, className }: TextTruncateProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn('block truncate', className)}>{text}</span>
      </TooltipTrigger>
      <TooltipContent>
        <p className="max-w-xs break-words text-xs">{text}</p>
      </TooltipContent>
    </Tooltip>
  );
}
