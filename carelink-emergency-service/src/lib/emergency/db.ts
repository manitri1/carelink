/**
 * 긴급 신고 데이터베이스 연동
 */
import { createClient } from "@supabase/supabase-js";
import type { EmergencyReport, CreateReportRequest, UpdateReportStatusRequest } from "@/lib/types/emergency";
import { config } from "@/lib/config";

const supabase = createClient(
  config.database.supabaseUrl || "",
  config.database.supabaseKey || ""
);

/**
 * 긴급 신고 생성
 */
export async function createEmergencyReport(
  request: CreateReportRequest
): Promise<EmergencyReport> {
  const { data, error } = await supabase
    .from("emergency_reports")
    .insert({
      patient_id: request.patientId,
      user_id: request.userId,
      status: "pending",
      trigger_type: request.triggerType,
      latitude: request.location.latitude,
      longitude: request.location.longitude,
      accuracy: request.location.accuracy,
      risk_score: request.riskScore,
      description: request.description,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create emergency report: ${error.message}`);
  }

  return mapToEmergencyReport(data);
}

/**
 * 긴급 신고 조회 (ID로)
 */
export async function findEmergencyReportById(id: string): Promise<EmergencyReport | null> {
  const { data, error } = await supabase
    .from("emergency_reports")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to find emergency report: ${error.message}`);
  }

  return data ? mapToEmergencyReport(data) : null;
}

/**
 * 긴급 신고 목록 조회
 */
export async function findEmergencyReports(
  patientId?: string,
  userId?: string,
  status?: string,
  limit: number = 100
): Promise<EmergencyReport[]> {
  let query = supabase
    .from("emergency_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (patientId) {
    query = query.eq("patient_id", patientId);
  }

  if (userId) {
    query = query.eq("user_id", userId);
  }

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to find emergency reports: ${error.message}`);
  }

  return (data || []).map(mapToEmergencyReport);
}

/**
 * 긴급 신고 상태 업데이트
 */
export async function updateEmergencyReportStatus(
  id: string,
  request: UpdateReportStatusRequest
): Promise<EmergencyReport> {
  const updateData: any = {
    status: request.status,
    updated_at: new Date().toISOString(),
  };

  if (request.status === "submitted" && !updateData.submitted_at) {
    updateData.submitted_at = new Date().toISOString();
  }

  if (request.status === "completed") {
    updateData.completed_at = new Date().toISOString();
  }

  if (request.status === "cancelled") {
    updateData.cancelled_at = new Date().toISOString();
  }

  if (request.controlCenterReportId) {
    updateData.control_center_report_id = request.controlCenterReportId;
  }

  const { data, error } = await supabase
    .from("emergency_reports")
    .update(updateData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update emergency report: ${error.message}`);
  }

  return mapToEmergencyReport(data);
}

/**
 * 긴급 신고 취소
 */
export async function cancelEmergencyReport(id: string): Promise<EmergencyReport> {
  return updateEmergencyReportStatus(id, {
    status: "cancelled",
  });
}

/**
 * 데이터베이스 결과를 EmergencyReport로 변환
 */
function mapToEmergencyReport(data: any): EmergencyReport {
  return {
    id: data.id,
    patientId: data.patient_id,
    userId: data.user_id,
    status: data.status,
    triggerType: data.trigger_type,
    location: {
      latitude: data.latitude,
      longitude: data.longitude,
      accuracy: data.accuracy,
    },
    riskScore: data.risk_score,
    description: data.description,
    controlCenterReportId: data.control_center_report_id,
    submittedAt: data.submitted_at ? new Date(data.submitted_at) : undefined,
    completedAt: data.completed_at ? new Date(data.completed_at) : undefined,
    cancelledAt: data.cancelled_at ? new Date(data.cancelled_at) : undefined,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

