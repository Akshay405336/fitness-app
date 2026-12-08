import { Button } from '@/components/ui/button';

interface FormActionsProps {
  submitLabel?: string;
  cancelLabel?: string;
  isSubmitting?: boolean;
  onCancel?: () => void;
}

export function FormActions({
  submitLabel = 'Save changes',
  cancelLabel = 'Cancel',
  isSubmitting = false,
  onCancel,
}: FormActionsProps) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
      {onCancel ? (
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {cancelLabel}
        </Button>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : submitLabel}
      </Button>
    </div>
  );
}
