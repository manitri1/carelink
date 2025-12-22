'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  value?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  showStepper?: boolean;
  showSlider?: boolean;
}

export function NumberInput({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  showStepper = true,
  showSlider = false,
  className,
  ...props
}: NumberInputProps) {
  const handleIncrement = () => {
    const newValue = Math.min((value || 0) + step, max);
    onChange?.(newValue);
  };

  const handleDecrement = () => {
    const newValue = Math.max((value || 0) - step, min);
    onChange?.(newValue);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numValue = parseFloat(e.target.value) || 0;
    const clampedValue = Math.max(min, Math.min(max, numValue));
    onChange?.(clampedValue);
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numValue = parseFloat(e.target.value);
    onChange?.(numValue);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {showStepper && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={handleDecrement}
            disabled={value !== undefined && value <= min}
          >
            <Minus className="h-4 w-4" />
          </Button>
        )}
        <Input
          type="number"
          value={value ?? ''}
          onChange={handleInputChange}
          min={min}
          max={max}
          step={step}
          className={cn(
            showStepper && 'text-center',
            className
          )}
          {...props}
        />
        {showStepper && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={handleIncrement}
            disabled={value !== undefined && value >= max}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>
      {showSlider && (
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value ?? min}
          onChange={handleSliderChange}
          className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, hsl(var(--primary)) 0%, hsl(var(--primary)) ${((value ?? min) - min) / (max - min) * 100}%, hsl(var(--muted)) ${((value ?? min) - min) / (max - min) * 100}%, hsl(var(--muted)) 100%)`,
          }}
        />
      )}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>최소: {min}</span>
        <span>최대: {max}</span>
      </div>
    </div>
  );
}

