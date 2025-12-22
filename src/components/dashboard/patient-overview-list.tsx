'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PatientOverviewCard } from './patient-overview-card';
import { usePatients } from '@/hooks/use-patients';
import { Plus, Users } from 'lucide-react';
import type { Patient } from '@/lib/location/types';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

interface PatientOverviewListProps {
  selectedPatientId?: string | null;
  onSelectPatient: (patientId: string) => void;
  onViewDetails: (patientId: string) => void;
}

type FilterTab = 'all' | 'active' | 'inactive';

export function PatientOverviewList({
  selectedPatientId,
  onSelectPatient,
  onViewDetails,
}: PatientOverviewListProps) {
  const router = useRouter();
  const { data: patients, isLoading } = usePatients();
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  const handleAddPatient = () => {
    router.push('/caregiver');
  };

  const filteredPatients = patients?.filter((patient) => {
    if (filterTab === 'all') return true;
    // TODO: 실제 활성/비활성 상태 확인 로직 추가
    return true;
  }) ?? [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted animate-pulse rounded" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 헤더 및 탭 필터 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">환자 개요</h2>
            <p className="text-sm text-muted-foreground mt-1">
              등록된 환자 목록을 확인하고 관리하세요
            </p>
          </div>
          <Button onClick={handleAddPatient} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            환자 추가
          </Button>
        </div>

        {/* 탭 필터 */}
        <div className="flex gap-2 border-b">
          <button
            onClick={() => setFilterTab('all')}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
              filterTab === 'all'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            전체
          </button>
          <button
            onClick={() => setFilterTab('active')}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
              filterTab === 'active'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            활성
          </button>
          <button
            onClick={() => setFilterTab('inactive')}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
              filterTab === 'inactive'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            비활성
          </button>
        </div>
      </div>

      {/* 요약 카드 */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              전체 환자
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{patients?.length ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              활성 환자
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {patients?.filter(() => true).length ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              경보 발생
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
          </CardContent>
        </Card>
      </div>

      {/* 환자 목록 */}
      {filteredPatients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 mb-6">
              <Users className="h-10 w-10 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">등록된 환자가 없습니다</h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              환자를 등록하고 시뮬레이션 모드로 디바이스를 연결하여 앱의 모든 기능을 테스트해보세요.
            </p>
            <div className="space-y-3 w-full max-w-md">
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold mt-0.5">
                  1
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">환자 등록</p>
                  <p className="text-xs text-muted-foreground">보호할 환자 정보를 등록하세요</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold mt-0.5">
                  2
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">시뮬레이션 모드로 디바이스 연결 (권장)</p>
                  <p className="text-xs text-muted-foreground">실제 디바이스 없이 바로 테스트 가능</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold mt-0.5">
                  3
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">안전 구역 설정</p>
                  <p className="text-xs text-muted-foreground">지오펜스를 설정하여 경보를 받으세요</p>
                </div>
              </div>
            </div>
            <Button onClick={handleAddPatient} size="lg" className="mt-6">
              <Plus className="h-4 w-4 mr-2" />
              첫 환자 추가하기
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredPatients.map((patient) => (
            <PatientOverviewCard
              key={patient.id}
              patient={patient}
              isSelected={selectedPatientId === patient.id}
              onClick={() => onSelectPatient(patient.id)}
              onViewDetails={() => onViewDetails(patient.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

