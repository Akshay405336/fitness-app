'use client';

import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { type Control, Controller, type FieldValues, type Path } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

import { FormField } from './form-field';

interface DatePickerFieldProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  label: string;
  placeholder?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
}

export function DatePickerField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  placeholder = 'Pick a date',
  description,
  required,
  disabled,
}: DatePickerFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const rawValue: unknown = field.value;
        const selectedDate = rawValue instanceof Date ? rawValue : undefined;
        return (
          <FormField
            label={label}
            htmlFor={name}
            required={required}
            description={description}
            error={fieldState.error?.message}
          >
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id={name}
                  type="button"
                  variant="outline"
                  disabled={disabled}
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !selectedDate && 'text-muted-foreground',
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                  {selectedDate ? format(selectedDate, 'PPP') : placeholder}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={selectedDate} onSelect={field.onChange} />
              </PopoverContent>
            </Popover>
          </FormField>
        );
      }}
    />
  );
}
