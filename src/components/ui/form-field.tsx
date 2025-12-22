'use client';

import { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { AlertCircle } from 'lucide-react';
import { HelpTooltip } from '@/components/common/help-tooltip';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  helpText?: string;
  example?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  required = false,
  error,
  helpText,
  example,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center gap-1">
        <Label htmlFor={label.toLowerCase().replace(/\s+/g, '-')}>
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </Label>
        {helpText && (
          <HelpTooltip content={helpText} size="xs" />
        )}
      </div>
      <div className="relative">
        {children}
        {error && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <AlertCircle className="h-4 w-4 text-destructive" />
          </div>
        )}
      </div>
      {error && (
        <p className="text-sm text-destructive flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
      {!error && helpText && (
        <p className="text-xs text-muted-foreground">{helpText}</p>
      )}
      {!error && example && (
        <p className="text-xs text-muted-foreground">
          예: <span className="font-mono">{example}</span>
        </p>
      )}
    </div>
  );
}

