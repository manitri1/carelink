'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Calendar, TrendingUp, Activity } from 'lucide-react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, subDays } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { ActivityLog, ActivityPattern } from '@/lib/activity/types';

interface ActivityPatternVisualizationProps {
  patientId: string;
  activityLogs: ActivityLog[];
}

const activityTypeLabels: Record<string, string> = {
  walking: '산책/이동',
  resting: '휴식',
  eating: '식사',
  medication: '복약',
  bathroom: '화장실',
  other: '기타',
};

const moodColors: Record<string, string> = {
  happy: '#10b981',
  calm: '#3b82f6',
  neutral: '#6b7280',
  sad: '#f59e0b',
  agitated: '#ef4444',
};

export function ActivityPatternVisualization({
  patientId,
  activityLogs,
}: ActivityPatternVisualizationProps) {
  // 주간 활동 패턴 데이터 생성
  const weekStart = startOfWeek(new Date(), { locale: ko });
  const weekDays = eachDayOfInterval({ start: weekStart, end: endOfWeek(new Date(), { locale: ko }) });

  const weeklyData = weekDays.map((day) => {
    const dayLogs = activityLogs.filter(
      (log) => format(new Date(log.timestamp), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd')
    );
    return {
      date: format(day, 'EEE', { locale: ko }),
      활동: dayLogs.length,
      총시간: dayLogs.reduce((sum, log) => sum + (log.duration || 0), 0),
    };
  });

  // 활동 유형별 통계
  const activityTypeData = Object.entries(
    activityLogs.reduce((acc, log) => {
      acc[log.activityType] = (acc[log.activityType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([type, count]) => ({
    name: activityTypeLabels[type] || type,
    value: count,
  }));

  // 기분별 통계
  const moodData = Object.entries(
    activityLogs
      .filter((log) => log.mood)
      .reduce((acc, log) => {
        if (log.mood) {
          acc[log.mood] = (acc[log.mood] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>)
  ).map(([mood, count]) => ({
    name: mood === 'happy' ? '행복' : mood === 'calm' ? '평온' : mood === 'neutral' ? '보통' : mood === 'sad' ? '슬픔' : '불안',
    value: count,
    color: moodColors[mood] || '#6b7280',
  }));

  // 최근 7일 활동 요약
  const recent7Days = activityLogs.filter(
    (log) => new Date(log.timestamp) >= subDays(new Date(), 7)
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          행동 패턴 시각화
        </CardTitle>
        <CardDescription>활동 로그를 기반으로 한 행동 패턴 분석</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="weekly" className="space-y-4">
          <TabsList>
            <TabsTrigger value="weekly">주간 활동</TabsTrigger>
            <TabsTrigger value="types">활동 유형</TabsTrigger>
            <TabsTrigger value="mood">기분 분석</TabsTrigger>
          </TabsList>

          <TabsContent value="weekly" className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                이번 주 활동 패턴
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="활동" fill="#3b82f6" name="활동 횟수" />
                  <Bar dataKey="총시간" fill="#10b981" name="총 시간 (분)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="types" className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">활동 유형별 분포</h3>
              {activityTypeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={activityTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {activityTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#6b7280'][index % 6]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  <p>활동 데이터가 없습니다</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="mood" className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">기분 분석</h3>
              {moodData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={moodData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {moodData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                  <p>기분 데이터가 없습니다</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* 요약 통계 */}
        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t">
          <div className="text-center">
            <p className="text-2xl font-bold">{recent7Days.length}</p>
            <p className="text-sm text-muted-foreground">최근 7일 활동</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">
              {Math.round(recent7Days.reduce((sum, log) => sum + (log.duration || 0), 0) / 60)}
            </p>
            <p className="text-sm text-muted-foreground">총 활동 시간 (시간)</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">
              {activityTypeData.length > 0
                ? activityTypeData.reduce((max, item) => (item.value > max.value ? item : max), activityTypeData[0]).name
                : '-'}
            </p>
            <p className="text-sm text-muted-foreground">가장 빈번한 활동</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

