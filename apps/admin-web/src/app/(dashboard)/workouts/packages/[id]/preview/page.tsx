import { PackagePreviewView } from '@/features/workout/components/package-preview-view';

export const metadata = {
  title: 'Mobile Preview | Fitness Platform Admin',
};

export default async function WorkoutPackagePreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PackagePreviewView packageId={id} />;
}
