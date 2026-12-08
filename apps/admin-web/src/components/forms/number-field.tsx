'use client';

import { type Control, Controller, type FieldValues, type Path } from 'react-hook-form';

import { Input } from '@/components/ui/input';

import { FormField } from './form-field';

interface NumberFieldProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  label: string;
  placeholder?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
}

export function NumberField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  description,
  required,
  disabled,
  min,
  max,
  step,
}: NumberFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          htmlFor={name}
          required={required}
          description={description}
          error={fieldState.error?.message}
        >
          <Input
            id={name}
            type="number"
            min={min}
            max={max}
            step={step}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={Boolean(fieldState.error)}
            value={field.value ?? ''}
            onChange={(event) => {
              const raw = event.target.value;
              field.onChange(raw === '' ? '' : Number(raw));
            }}
            onBlur={field.onBlur}
          />
        </FormField>
      )}
    />
  );
}
