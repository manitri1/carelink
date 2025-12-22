'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

interface DateRangePickerProps {
  startDate?: Date;
  endDate?: Date;
  onDateRangeChange: (range: { start: Date; end: Date } | undefined) => void;
}

const PRESET_RANGES = [
  { label: '오늘', days: 0 },
  { label: '최근 7일', days: 7 },
  { label: '최근 30일', days: 30 },
  { label: '최근 90일', days: 90 },
] as const;

export function DateRangePicker({ startDate, endDate, onDateRangeChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localStartDate, setLocalStartDate] = useState(
    startDate ? format(startDate, 'yyyy-MM-dd') : ''
  );
  const [localEndDate, setLocalEndDate] = useState(
    endDate ? format(endDate, 'yyyy-MM-dd') : ''
  );

  const handlePreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    
    setLocalStartDate(format(start, 'yyyy-MM-dd'));
    setLocalEndDate(format(end, 'yyyy-MM-dd'));
    onDateRangeChange({ start, end });
    setIsOpen(false);
  };

  const handleApply = () => {
    if (localStartDate && localEndDate) {
      onDateRangeChange({
        start: new Date(localStartDate),
        end: new Date(localEndDate),
      });
    }
    setIsOpen(false);
  };

  const handleClear = () => {
    setLocalStartDate('');
    setLocalEndDate('');
    onDateRangeChange(undefined);
    setIsOpen(false);
  };

  const hasActiveRange = startDate && endDate;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Calendar className="h-4 w-4 mr-2" />
          {hasActiveRange
            ? `${format(startDate!, 'yyyy-MM-dd', { locale: ko })} ~ ${format(endDate!, 'yyyy-MM-dd', { locale: ko })}`
            : '시간 범위 선택'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">시간 범위 선택</h4>
            {hasActiveRange && (
              <Button variant="ghost" size="sm" onClick={handleClear}>
                <X className="h-4 w-4 mr-1" />
                초기화
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-xs">빠른 선택</Label>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_RANGES.map((preset) => (
                <Button
                  key={preset.label}
                  variant="outline"
                  size="sm"
                  onClick={() => handlePreset(preset.days)}
                  className="text-xs"
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>커스텀 범위</Label>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="startDate" className="text-xs">시작일</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={localStartDate}
                  onChange={(e) => setLocalStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="endDate" className="text-xs">종료일</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={localEndDate}
                  onChange={(e) => setLocalEndDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleApply} className="flex-1" disabled={!localStartDate || !localEndDate}>
              적용
            </Button>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              취소
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

