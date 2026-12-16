'use client';

import { Check, ChevronsUpDown, X } from 'lucide-react';
import { type Control, Controller, type FieldValues, type Path } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

import { FormField } from './form-field';
import { type SelectOption } from './select-field';

interface MultiSelectFieldProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  label: string;
  options: SelectOption[];
  placeholder?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
}

export function MultiSelectField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder = 'Select items...',
  description,
  required,
  disabled,
}: MultiSelectFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const selectedValues: string[] = Array.isArray(field.value) ? field.value : [];

        const toggleValue = (val: string) => {
          const next = selectedValues.includes(val)
            ? selectedValues.filter((item) => item !== val)
            : [...selectedValues, val];
          field.onChange(next);
        };

        return (
          <FormField
            label={label}
            htmlFor={name}
            required={required}
            description={description}
            error={fieldState.error?.message}
          >
            <Popover modal>
              <PopoverTrigger asChild>
                <Button
                  id={name}
                  type="button"
                  variant="outline"
                  disabled={disabled}
                  className="min-h-9 h-auto w-full justify-between font-normal"
                >
                  <div className="flex flex-wrap gap-1">
                    {selectedValues.length === 0 ? (
                      <span className="text-muted-foreground">{placeholder}</span>
                    ) : (
                      selectedValues.map((val) => {
                        const match = options.find((opt) => opt.value === val);
                        return (
                          <Badge key={val} variant="secondary" className="gap-1 text-xs">
                            <span>{match?.label ?? val}</span>
                            {!disabled ? (
                              <X
                                className="h-3 w-3 cursor-pointer"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleValue(val);
                                }}
                              />
                            ) : null}
                          </Badge>
                        );
                      })
                    )}
                  </div>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Filter options..." />
                  <CommandList>
                    <CommandEmpty>No options found.</CommandEmpty>
                    <CommandGroup>
                      {options.map((option) => {
                        const isSelected = selectedValues.includes(option.value);
                        return (
                          <CommandItem
                            key={option.value}
                            onSelect={() => toggleValue(option.value)}
                          >
                            <Check
                              className={cn(
                                'mr-2 h-4 w-4',
                                isSelected ? 'opacity-100' : 'opacity-0',
                              )}
                            />
                            <span>{option.label}</span>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </FormField>
        );
      }}
    />
  );
}
