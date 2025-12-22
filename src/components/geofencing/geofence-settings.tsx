'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { usePatients } from '@/hooks/use-patients';
import { useAuthStore } from '@/store/auth-store';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GeoFenceEditor } from './geofence-editor';
import { fetchGeoFences, deleteGeoFence, updateGeoFence, type GeoFence } from '@/lib/geofencing/api';
import { Plus, Trash2, Edit, MapPin } from 'lucide-react';

export function GeoFenceSettings() {
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const { data: patients } = usePatients();
  const { user } = useAuthStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Geo-fence 목록 조회
  const { data: geoFences = [], isLoading } = useQuery({
    queryKey: ['geofences', selectedPatientId],
    queryFn: () => {
      if (!selectedPatientId) {
        return Promise.resolve([]);
      }
      return fetchGeoFences(selectedPatientId);
    },
    enabled: !!selectedPatientId,
  });

  // Geo-fence 삭제
  const deleteMutation = useMutation({
    mutationFn: deleteGeoFence,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['geofences', selectedPatientId] });
      toast({
        title: '삭제 완료',
        description: 'Geo-fence가 삭제되었습니다.',
      });
      setDeleteTargetId(null);
    },
    onError: (error) => {
      toast({
        title: '삭제 실패',
        description: error instanceof Error ? error.message : 'Geo-fence 삭제에 실패했습니다.',
        variant: 'destructive',
      });
    },
  });

  // Geo-fence 활성화/비활성화
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateGeoFence(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['geofences', selectedPatientId] });
      toast({
        title: '업데이트 완료',
        description: 'Geo-fence 상태가 변경되었습니다.',
      });
    },
    onError: (error) => {
      toast({
        title: '업데이트 실패',
        description: error instanceof Error ? error.message : 'Geo-fence 업데이트에 실패했습니다.',
        variant: 'destructive',
      });
    },
  });

  const handleDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  const handleConfirmDelete = () => {
    if (deleteTargetId) {
      deleteMutation.mutate(deleteTargetId);
    }
  };

  const handleSave = async (geoFence: GeoFence) => {
    queryClient.invalidateQueries({ queryKey: ['geofences', selectedPatientId] });
    setIsEditorOpen(false);
  };

  // 첫 번째 환자 자동 선택
  if (patients && patients.length > 0 && !selectedPatientId) {
    setSelectedPatientId(patients[0].id);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>안전 구역 관리</CardTitle>
          <CardDescription>
            환자별 안전 구역(Geo-fence)을 설정하고 관리하세요
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="patient-select">환자 선택</Label>
            <Select
              value={selectedPatientId || ''}
              onValueChange={setSelectedPatientId}
            >
              <SelectTrigger id="patient-select">
                <SelectValue placeholder="환자를 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                {patients?.map((patient) => (
                  <SelectItem key={patient.id} value={patient.id}>
                    {patient.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedPatientId && (
            <>
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold">설정된 안전 구역</h3>
                  <p className="text-sm text-muted-foreground">
                    {geoFences.length}개의 안전 구역이 설정되어 있습니다
                  </p>
                </div>
                <Button onClick={() => setIsEditorOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  새 안전 구역 추가
                </Button>
              </div>

              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  로딩 중...
                </div>
              ) : geoFences.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>설정된 안전 구역이 없습니다</p>
                  <p className="text-sm mt-2">새 안전 구역을 추가해주세요</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {geoFences.map((gf) => (
                    <Card key={gf.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between">
                          <div className="space-y-2 flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{gf.name}</h4>
                              <Badge variant={gf.isActive ? 'default' : 'secondary'}>
                                {gf.isActive ? '활성' : '비활성'}
                              </Badge>
                              <Badge variant="outline">{gf.type === 'circle' ? '원형' : '다각형'}</Badge>
                            </div>
                            <div className="text-sm text-muted-foreground space-y-1">
                              <p>버퍼 거리: {gf.bufferDistance || 10}m</p>
                              <p>생성일: {new Date(gf.createdAt).toLocaleDateString('ko-KR')}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={gf.isActive}
                                onCheckedChange={(checked) =>
                                  toggleActiveMutation.mutate({ id: gf.id, isActive: checked })
                                }
                              />
                              <Label className="text-sm">활성화</Label>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(gf.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {isEditorOpen && selectedPatientId && user && (
        <GeoFenceEditor
          patientId={selectedPatientId}
          userId={user.id}
          existingGeoFences={geoFences}
          onSave={handleSave}
          onCancel={() => setIsEditorOpen(false)}
        />
      )}

      <AlertDialog open={!!deleteTargetId} onOpenChange={(open) => !open && setDeleteTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>안전 구역 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 안전 구역을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

