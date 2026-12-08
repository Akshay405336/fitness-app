import { EmptyState } from '@/components/common/empty-state';

interface DataTableEmptyProps {
  title?: string;
  description?: string;
}

export function DataTableEmpty({
  title = 'No records found',
  description = 'Try adjusting your search or filter criteria.',
}: DataTableEmptyProps) {
  return <EmptyState title={title} description={description} className="border-none py-8" />;
}
