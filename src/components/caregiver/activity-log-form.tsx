'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuthStore } from '@/store/auth-store';
import { Calendar, Clock, MapPin, Smile } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

const activityLogSchema = z.object({
  activityType: z.enum(['walking', 'resting', 'eating', 'medication', 'bathroom', 'other']),
  description: z.string().optional(),
  duration: z.number().min(0).max(1440).optional(),
  mood: z.enum(['happy', 'calm', 'agitated', 'sad', 'neutral']).optional(),
  notes: z.string().max(500).optional(),
  timestamp: z.date().optional(),
});

type ActivityLogFormData = z.infer<typeof activityLogSchema>;

interface ActivityLogFormProps {
  patientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ActivityLogFormData) => Promise<void>;
  initialLocation?: { latitude: number; longitude: number };
}

export function ActivityLogForm({
  patientId,
  open,
  onOpenChange,
  onSubmit,
  initialLocation,
}: ActivityLogFormProps) {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<ActivityLogFormData>({
    resolver: zodResolver(activityLogSchema),
    defaultValues: {
      timestamp: new Date(),
      mood: 'neutral',
    },
  });

  const activityType = watch('activityType');
  const timestamp = watch('timestamp');

  const handleFormSubmit = async (data: ActivityLogFormData) => {
    if (!user) {
      toast({
        title: '오류',
        description: '로그인이 필요합니다.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(data);
      reset();
      onOpenChange(false);
      toast({
        title: '저장 완료',
        description: '활동 로그가 저장되었습니다.',
      });
    } catch (error) {
      toast({
        title: '저장 실패',
        description: error instanceof Error ? error.message : '활동 로그 저장에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>일일 활동 로그 입력</DialogTitle>
          <DialogDescription>
            환자의 활동을 기록하여 행동 패턴을 분석할 수 있습니다.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="activityType">
                <Clock className="h-4 w-4 inline mr-1" />
                활동 유형 *
              </Label>
              <Select
                value={activityType}
                onValueChange={(value) => setValue('activityType', value as any)}
              >
                <SelectTrigger id="activityType">
                  <SelectValue placeholder="활동 유형 선택" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="walking">산책/이동</SelectItem>
                  <SelectItem value="resting">휴식</SelectItem>
                  <SelectItem value="eating">식사</SelectItem>
                  <SelectItem value="medication">복약</SelectItem>
                  <SelectItem value="bathroom">화장실</SelectItem>
                  <SelectItem value="other">기타</SelectItem>
                </SelectContent>
              </Select>
              {errors.activityType && (
                <p className="text-sm text-destructive">{errors.activityType.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">지속 시간 (분)</Label>
              <Input
                id="duration"
                type="number"
                min="0"
                max="1440"
                {...register('duration', { valueAsNumber: true })}
                placeholder="예: 30"
              />
              {errors.duration && (
                <p className="text-sm text-destructive">{errors.duration.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">설명</Label>
            <Input
              id="description"
              {...register('description')}
              placeholder="예: 공원 산책, 점심 식사 등"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="timestamp">
                <Calendar className="h-4 w-4 inline mr-1" />
                시간
              </Label>
              <Input
                id="timestamp"
                type="datetime-local"
                value={
                  timestamp
                    ? format(timestamp, "yyyy-MM-dd'T'HH:mm", { locale: ko })
                    : format(new Date(), "yyyy-MM-dd'T'HH:mm", { locale: ko })
                }
                onChange={(e) => {
                  const date = new Date(e.target.value);
                  setValue('timestamp', date);
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mood">
                <Smile className="h-4 w-4 inline mr-1" />
                기분
              </Label>
              <Select
                value={watch('mood') || 'neutral'}
                onValueChange={(value) => setValue('mood', value as any)}
              >
                <SelectTrigger id="mood">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="happy">행복</SelectItem>
                  <SelectItem value="calm">평온</SelectItem>
                  <SelectItem value="neutral">보통</SelectItem>
                  <SelectItem value="sad">슬픔</SelectItem>
                  <SelectItem value="agitated">불안</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {initialLocation && (
            <div className="space-y-2">
              <Label>
                <MapPin className="h-4 w-4 inline mr-1" />
                위치
              </Label>
              <div className="text-sm text-muted-foreground p-2 bg-muted rounded">
                {initialLocation.latitude.toFixed(6)}, {initialLocation.longitude.toFixed(6)}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">메모</Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="추가 메모를 입력하세요 (최대 500자)"
              rows={3}
              maxLength={500}
            />
            {errors.notes && (
              <p className="text-sm text-destructive">{errors.notes.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? '저장 중...' : '저장'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

