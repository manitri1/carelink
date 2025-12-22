'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Filter, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface MapFiltersProps {
  maxPoints: number;
  onMaxPointsChange: (value: number) => void;
  timeRange?: { start: Date; end: Date };
  onTimeRangeChange?: (range: { start: Date; end: Date } | undefined) => void;
  totalPoints: number;
}

export function MapFilters({
  maxPoints,
  onMaxPointsChange,
  timeRange,
  onTimeRangeChange,
  totalPoints,
}: MapFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localMaxPoints, setLocalMaxPoints] = useState(maxPoints.toString());
  const [localStartDate, setLocalStartDate] = useState(
    timeRange?.start.toISOString().split('T')[0] || ''
  );
  const [localEndDate, setLocalEndDate] = useState(
    timeRange?.end.toISOString().split('T')[0] || ''
  );

  const handleApply = () => {
    const points = parseInt(localMaxPoints) || totalPoints;
    onMaxPointsChange(Math.min(points, totalPoints));

    if (onTimeRangeChange) {
      if (localStartDate && localEndDate) {
        onTimeRangeChange({
          start: new Date(localStartDate),
          end: new Date(localEndDate),
        });
      } else {
        onTimeRangeChange(undefined);
      }
    }

    setIsOpen(false);
  };

  const handleClear = () => {
    setLocalMaxPoints(totalPoints.toString());
    setLocalStartDate('');
    setLocalEndDate('');
    onMaxPointsChange(totalPoints);
    if (onTimeRangeChange) {
      onTimeRangeChange(undefined);
    }
    setIsOpen(false);
  };

  const hasActiveFilters = maxPoints < totalPoints || timeRange !== undefined;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="relative">
          <Filter className="h-4 w-4 mr-2" />
          필터
          {hasActiveFilters && (
            <Badge variant="secondary" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
              !
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">지도 필터</h4>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={handleClear}>
                <X className="h-4 w-4 mr-1" />
                초기화
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="maxPoints">최대 표시 포인트 수</Label>
            <Input
              id="maxPoints"
              type="number"
              min="10"
              max={totalPoints}
              value={localMaxPoints}
              onChange={(e) => setLocalMaxPoints(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              전체 {totalPoints}개 중 {Math.min(parseInt(localMaxPoints) || totalPoints, totalPoints)}개 표시
            </p>
          </div>

          {onTimeRangeChange && (
            <div className="space-y-2">
              <Label>시간 범위</Label>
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
          )}

          <div className="flex gap-2">
            <Button onClick={handleApply} className="flex-1">적용</Button>
            <Button variant="outline" onClick={() => setIsOpen(false)}>취소</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

