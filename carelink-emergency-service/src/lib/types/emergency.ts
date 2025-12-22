/**
 * 긴급 신고 타입 정의
 */

export type ReportStatus = 
  | "pending"      // 대기 중
  | "submitted"    // 제출됨
  | "in_progress"  // 진행 중
  | "completed"    // 완료
  | "cancelled";   // 취소됨

export type TriggerType = 
  | "manual"           // 수동 신고
  | "geofence_exit"    // Geo-fence 이탈
  | "ai_high_risk";    // AI 위험 점수 높음

export interface EmergencyReport {
  id: string;
  patientId: string;
  userId: string;
  status: ReportStatus;
  triggerType: TriggerType;
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  riskScore?: number;
  description?: string;
  controlCenterReportId?: string;
  submittedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateReportRequest {
  patientId: string;
  userId: string;
  triggerType: TriggerType;
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  riskScore?: number;
  description?: string;
}

export interface UpdateReportStatusRequest {
  status: ReportStatus;
  controlCenterReportId?: string;
}

