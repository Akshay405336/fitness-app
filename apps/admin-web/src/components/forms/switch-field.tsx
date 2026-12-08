'use client';

import { type Control, Controller, type FieldValues, type Path } from 'react-hook-form';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

interface SwitchFieldProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function SwitchField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
}: SwitchFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="space-y-1">
          <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2.5">
            <div className="space-y-0.5">
              <Label htmlFor={name} className="text-[13px] font-medium">
                {label}
              </Label>
              {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
            </div>
            <Switch
              id={name}
              checked={Boolean(field.value)}
              onCheckedChange={field.onChange}
              disabled={disabled}
            />
          </div>
          {fieldState.error?.message ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {fieldState.error.message}
            </p>
          ) : null}
        </div>
      )}
    />
  );
}
