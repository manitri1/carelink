'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { NumberInput } from '@/components/ui/number-input';
import { Loader2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import type { Patient } from '@/lib/location/types';

const patientSchema = z.object({
  name: z.string().min(2, '이름은 최소 2자 이상이어야 합니다.'),
  age: z.number().min(0).max(150).optional().or(z.literal('')),
  gender: z.enum(['male', 'female', 'other']).optional(),
  diagnosis: z.string().optional(),
  emergencyContact: z.string().optional(),
  emergencyPhone: z.string().optional(),
});

type PatientFormData = z.infer<typeof patientSchema>;

interface PatientFormProps {
  patient?: Patient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    name: string;
    age?: number;
    gender?: 'male' | 'female' | 'other';
    diagnosis?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  }) => Promise<void>;
}

export function PatientForm({
  patient,
  open,
  onOpenChange,
  onSubmit,
}: PatientFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    mode: 'onBlur', // onBlur에서 검증
    reValidateMode: 'onChange', // 변경 시 재검증
    defaultValues: {
      name: '',
      age: undefined,
      gender: undefined,
      diagnosis: '',
      emergencyContact: '',
      emergencyPhone: '',
    },
  });

  // patient prop이 변경될 때마다 폼 값 업데이트
  useEffect(() => {
    if (patient) {
      reset({
        name: patient.name,
        age: patient.age || undefined,
        gender: patient.gender,
        diagnosis: patient.diagnosis || '',
        emergencyContact: patient.emergencyContact || '',
        emergencyPhone: patient.emergencyPhone || '',
      });
    } else {
      reset({
        name: '',
        age: undefined,
        gender: undefined,
        diagnosis: '',
        emergencyContact: '',
        emergencyPhone: '',
      });
    }
  }, [patient, reset]);

  const handleFormSubmit = async (data: PatientFormData) => {
    try {
      await onSubmit(data);
      // 성공 시에만 폼 초기화
      reset();
      onOpenChange(false);
    } catch (error) {
      // 실패 시 폼 데이터는 유지됨 (reset 호출 안 함)
      console.error('[PatientForm] 제출 실패:', error);
    }
  };

  const handleCancel = () => {
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {patient ? '환자 정보 수정' : '환자 등록'}
          </DialogTitle>
          <DialogDescription>
            {patient
              ? '환자 정보를 수정하세요.'
              : '새로운 환자를 등록하세요.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="이름"
              required
              error={errors.name?.message}
              helpText="환자의 이름을 입력하세요"
              example="홍길동"
            >
              <Input
                id="name"
                {...register('name')}
                className={errors.name ? 'border-destructive pr-8' : ''}
                placeholder="홍길동"
              />
            </FormField>

            <FormField
              label="나이"
              error={errors.age?.message}
              helpText="환자의 나이를 입력하세요 (0-150)"
            >
              <NumberInput
                value={watch('age')}
                onChange={(value) => setValue('age', value, { shouldValidate: true })}
                min={0}
                max={150}
                step={1}
                showStepper={true}
                className={errors.age ? 'border-destructive' : ''}
                placeholder="나이"
              />
            </FormField>
          </div>

          <FormField
            label="성별"
            helpText="환자의 성별을 선택하세요"
          >
            <Select
              value={watch('gender') || ''}
              onValueChange={(value) =>
                setValue('gender', value as 'male' | 'female' | 'other')
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="성별을 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">남성</SelectItem>
                <SelectItem value="female">여성</SelectItem>
                <SelectItem value="other">기타</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          <FormField
            label="진단명"
            helpText="환자의 진단명을 입력하세요"
            example="알츠하이머 치매"
          >
            <Input
              id="diagnosis"
              {...register('diagnosis')}
              placeholder="알츠하이머 치매"
            />
          </FormField>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="비상 연락처 이름"
              helpText="비상 시 연락할 사람의 이름"
              example="김철수"
            >
              <Input
                id="emergencyContact"
                {...register('emergencyContact')}
                placeholder="김철수"
              />
            </FormField>

            <FormField
              label="비상 연락처 전화번호"
              helpText="비상 시 연락할 전화번호"
              example="010-1234-5678"
            >
              <Input
                id="emergencyPhone"
                {...register('emergencyPhone')}
                placeholder="010-1234-5678"
                type="tel"
              />
            </FormField>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
              취소
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  저장 중...
                </>
              ) : (
                patient ? '수정' : '등록'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

