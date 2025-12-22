'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { PatientList } from '@/components/caregiver/patient-list';
import { PatientDetail } from '@/components/caregiver/patient-detail';
import { EnhancedPatientDetail } from '@/components/caregiver/enhanced-patient-detail';
import { MobilePatientDetail } from '@/components/caregiver/mobile-patient-detail';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { fetchActivityLogs, createActivityLog } from '@/lib/activity/api';
import type { ActivityLog, CreateActivityLogRequest } from '@/lib/activity/types';
import { PatientForm } from '@/components/caregiver/patient-form';
import { usePatients } from '@/hooks/use-patients';
import { Card, CardContent } from '@/components/ui/card';
import { useAuthStore } from '@/store/auth-store';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Patient } from '@/lib/location/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

async function createPatient(
  data: Omit<Patient, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  token: string
): Promise<Patient> {
  const response = await fetch('/api/patients', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create patient');
  }

  const result = await response.json();
  return result.patient;
}

async function updatePatient(
  patientId: string,
  data: Partial<Omit<Patient, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>,
  token: string
): Promise<Patient> {
  const response = await fetch(`/api/patients/${patientId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update patient');
  }

  const result = await response.json();
  return result.patient;
}

async function deletePatient(patientId: string, token: string): Promise<void> {
  const response = await fetch(`/api/patients/${patientId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete patient');
  }
}

export default function CaregiverPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { token, user } = useAuthStore();
  const { data: patients, isLoading } = usePatients();
  const queryClient = useQueryClient();

  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingPatientId, setDeletingPatientId] = useState<string | null>(null);

  // URL 파라미터에서 환자 ID 읽기
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const patientId = params.get('patient');
      if (patientId && patients) {
        const patient = patients.find(p => p.id === patientId);
        if (patient) {
          setSelectedPatientId(patientId);
        }
      }
    }
  }, [patients]);

  const createMutation = useMutation({
    mutationFn: (data: Omit<Patient, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!token) throw new Error('Token is required');
      return createPatient(data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      toast({
        title: '환자 등록 완료',
        description: '환자가 성공적으로 등록되었습니다.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '환자 등록 실패',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      patientId,
      data,
    }: {
      patientId: string;
      data: Partial<Omit<Patient, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>;
    }) => {
      if (!token) throw new Error('Token is required');
      return updatePatient(patientId, data, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      toast({
        title: '환자 정보 수정 완료',
        description: '환자 정보가 성공적으로 수정되었습니다.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '환자 정보 수정 실패',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (patientId: string) => {
      if (!token) throw new Error('Token is required');
      return deletePatient(patientId, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      setSelectedPatientId(null);
      toast({
        title: '환자 삭제 완료',
        description: '환자가 성공적으로 삭제되었습니다.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '환자 삭제 실패',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleAddPatient = () => {
    router.push('/caregiver/register');
  };

  const handleEditPatient = (patient: Patient) => {
    setEditingPatient(patient);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (data: {
    name: string;
    age?: number;
    gender?: 'male' | 'female' | 'other';
    diagnosis?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  }) => {
    if (editingPatient) {
      await updateMutation.mutateAsync({
        patientId: editingPatient.id,
        data,
      });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const handleDeletePatient = (patientId: string) => {
    setDeletingPatientId(patientId);
  };

  const confirmDelete = async () => {
    if (deletingPatientId) {
      await deleteMutation.mutateAsync(deletingPatientId);
      setDeletingPatientId(null);
    }
  };

  const selectedPatient = patients?.find((p) => p.id === selectedPatientId);

  // 활동 로그 조회
  const { data: activityLogs = [] } = useQuery<ActivityLog[]>({
    queryKey: ['activity-logs', selectedPatientId],
    queryFn: () => {
      if (!selectedPatientId) return Promise.resolve([]);
      return fetchActivityLogs(selectedPatientId);
    },
    enabled: !!selectedPatientId,
  });

  // 활동 로그 생성
  const createActivityLogMutation = useMutation({
    mutationFn: (request: CreateActivityLogRequest) => createActivityLog(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-logs', selectedPatientId] });
      toast({
        title: '활동 로그 저장 완료',
        description: '활동 로그가 성공적으로 저장되었습니다.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '활동 로그 저장 실패',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleCreateActivityLog = async (request: CreateActivityLogRequest) => {
    await createActivityLogMutation.mutateAsync(request);
  };

  if (isLoading) {
    return (
      <MainLayout showSidebar={true} showFooter={false}>
        <div className="container p-6">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center space-y-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground">환자 정보를 불러오는 중...</p>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout showSidebar={true} showFooter={false}>
      <div className="container p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">보호자 관리</h1>
          <p className="text-muted-foreground">
            환자 정보 및 행동 패턴을 관리하세요
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* 왼쪽: 환자 리스트 */}
          <div className={cn('lg:block', selectedPatientId && 'hidden')}>
            <PatientList
              patients={patients || []}
              selectedPatientId={selectedPatientId}
              onSelectPatient={setSelectedPatientId}
              onAddPatient={handleAddPatient}
              onEditPatient={handleEditPatient}
              onDeletePatient={handleDeletePatient}
            />
          </div>

          {/* 오른쪽: 환자 상세 정보 */}
          <div className={cn('lg:block', !selectedPatientId && 'hidden')}>
            {/* 모바일: MobilePatientDetail, 데스크톱: EnhancedPatientDetail */}
            <div className="lg:hidden">
              {selectedPatient ? (
                <MobilePatientDetail
                  patient={selectedPatient}
                  onEdit={() => handleEditPatient(selectedPatient)}
                  activityLogs={activityLogs}
                  onCreateActivityLog={handleCreateActivityLog}
                />
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <p className="text-muted-foreground">환자를 선택해주세요</p>
                  </CardContent>
                </Card>
              )}
            </div>
            <div className="hidden lg:block">
              <EnhancedPatientDetail
                patient={selectedPatient || null}
                onEdit={() => selectedPatient && handleEditPatient(selectedPatient)}
                activityLogs={activityLogs}
                onCreateActivityLog={handleCreateActivityLog}
              />
            </div>
          </div>
        </div>

        {/* 환자 수정 폼 (등록은 별도 페이지로 이동) */}
        {editingPatient && (
          <PatientForm
            patient={editingPatient}
            open={isFormOpen}
            onOpenChange={setIsFormOpen}
            onSubmit={handleFormSubmit}
          />
        )}

        {/* 삭제 확인 다이얼로그 */}
        <Dialog
          open={deletingPatientId !== null}
          onOpenChange={(open) => !open && setDeletingPatientId(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>환자 삭제 확인</DialogTitle>
              <DialogDescription>
                정말로 이 환자를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeletingPatientId(null)}
              >
                취소
              </Button>
              <Button
                onClick={confirmDelete}
                variant="destructive"
              >
                삭제
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}

