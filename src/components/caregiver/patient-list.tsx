'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Plus, User, Edit, Trash2 } from 'lucide-react';
import type { Patient } from '@/lib/location/types';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

interface PatientListProps {
  patients: Patient[];
  selectedPatientId?: string | null;
  onSelectPatient: (patientId: string) => void;
  onAddPatient: () => void;
  onEditPatient: (patient: Patient) => void;
  onDeletePatient: (patientId: string) => void;
}

export function PatientList({
  patients,
  selectedPatientId,
  onSelectPatient,
  onAddPatient,
  onEditPatient,
  onDeletePatient,
}: PatientListProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">환자 목록</h2>
        <Button onClick={onAddPatient} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          환자 추가
        </Button>
      </div>

      {patients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <User className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">등록된 환자가 없습니다</p>
            <Button onClick={onAddPatient} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              첫 환자 추가하기
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {patients.map((patient) => (
            <Card
              key={patient.id}
              className={`cursor-pointer transition-colors ${
                selectedPatientId === patient.id
                  ? 'border-primary bg-primary/5'
                  : 'hover:bg-muted/50'
              }`}
              onClick={() => onSelectPatient(patient.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>
                      {patient.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold truncate">{patient.name}</h3>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditPatient(patient);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePatient(patient.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-1 space-y-1">
                      {patient.age && (
                        <p className="text-sm text-muted-foreground">
                          나이: {patient.age}세
                        </p>
                      )}
                      {patient.gender && (
                        <p className="text-sm text-muted-foreground">
                          성별: {patient.gender === 'male' ? '남성' : patient.gender === 'female' ? '여성' : '기타'}
                        </p>
                      )}
                      {patient.diagnosis && (
                        <p className="text-sm text-muted-foreground truncate">
                          진단: {patient.diagnosis}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        등록일: {format(new Date(patient.createdAt), 'yyyy년 MM월 dd일', { locale: ko })}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

