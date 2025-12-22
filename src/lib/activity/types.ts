/**
 * 행동 패턴 및 활동 로그 타입 정의
 */

export interface ActivityLog {
  id: string;
  patientId: string;
  userId: string;
  activityType: 'walking' | 'resting' | 'eating' | 'medication' | 'bathroom' | 'other';
  description?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  duration?: number; // 분 단위
  timestamp: Date;
  mood?: 'happy' | 'calm' | 'agitated' | 'sad' | 'neutral';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateActivityLogRequest {
  patientId: string;
  userId: string;
  activityType: ActivityLog['activityType'];
  description?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  duration?: number;
  timestamp?: Date;
  mood?: ActivityLog['mood'];
  notes?: string;
}

export interface ActivityPattern {
  date: string;
  activities: ActivityLog[];
  totalDuration: number;
  activityCount: number;
}

