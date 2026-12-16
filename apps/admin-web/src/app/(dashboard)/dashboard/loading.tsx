import { LoadingState } from '@/components/common/loading-state';
import { PageContainer } from '@/components/layout/page-container';

export default function DashboardLoading() {
  return (
    <PageContainer>
      <LoadingState rows={6} />
    </PageContainer>
  );
}
