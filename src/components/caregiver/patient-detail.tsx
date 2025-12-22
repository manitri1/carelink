'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Phone, User, Calendar, FileText } from 'lucide-react';
import type { Patient } from '@/lib/location/types';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

interface PatientDetailProps {
  patient: Patient | null;
  onEdit: () => void;
}

export function PatientDetail({ patient, onEdit }: PatientDetailProps) {
  if (!patient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <User className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">환자를 선택해주세요</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="text-lg">
                  {patient.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl">{patient.name}</CardTitle>
                <CardDescription>
                  등록일: {format(new Date(patient.createdAt), 'yyyy년 MM월 dd일', { locale: ko })}
                </CardDescription>
              </div>
            </div>
            <Button onClick={onEdit} variant="outline" size="sm">
              <Edit className="h-4 w-4 mr-2" />
              수정
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {patient.age && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">나이</p>
                  <p className="text-sm text-muted-foreground">{patient.age}세</p>
                </div>
              </div>
            )}

            {patient.gender && (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">성별</p>
                  <p className="text-sm text-muted-foreground">
                    {patient.gender === 'male'
                      ? '남성'
                      : patient.gender === 'female'
                      ? '여성'
                      : '기타'}
                  </p>
                </div>
              </div>
            )}

            {patient.diagnosis && (
              <div className="flex items-center gap-2 md:col-span-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">진단명</p>
                  <Badge variant="secondary">{patient.diagnosis}</Badge>
                </div>
              </div>
            )}
          </div>

          {patient.emergencyContact && (
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold mb-3">비상 연락처</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm">{patient.emergencyContact}</p>
                </div>
                {patient.emergencyPhone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <a
                      href={`tel:${patient.emergencyPhone}`}
                      className="text-sm text-primary hover:underline"
                    >
                      {patient.emergencyPhone}
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

