/**
 * 관제센터 API 연동
 */
import { config } from "@/lib/config";
import type { EmergencyReport } from "@/lib/types/emergency";

export interface ControlCenterReport {
  reportId: string;
  patientId: string;
  location: {
    latitude: number;
    longitude: number;
  };
  description?: string;
  timestamp: string;
}

/**
 * 관제센터에 긴급 신고 제출
 */
export async function submitToControlCenter(
  report: EmergencyReport
): Promise<string> {
  if (!config.emergency.controlCenterApiUrl) {
    throw new Error("Control center API URL is not configured");
  }

  const controlCenterReport: ControlCenterReport = {
    reportId: report.id,
    patientId: report.patientId,
    location: {
      latitude: report.location.latitude,
      longitude: report.location.longitude,
    },
    description: report.description,
    timestamp: report.createdAt.toISOString(),
  };

  try {
    const response = await fetch(`${config.emergency.controlCenterApiUrl}/reports`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.emergency.controlCenterApiKey}`,
      },
      body: JSON.stringify(controlCenterReport),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Control center API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.reportId || data.id || report.id;
  } catch (error) {
    console.error("[Control Center] Failed to submit report:", error);
    throw error;
  }
}

/**
 * 관제센터 신고 상태 조회
 */
export async function getControlCenterReportStatus(
  controlCenterReportId: string
): Promise<{ status: string; updatedAt: string }> {
  if (!config.emergency.controlCenterApiUrl) {
    throw new Error("Control center API URL is not configured");
  }

  try {
    const response = await fetch(
      `${config.emergency.controlCenterApiUrl}/reports/${controlCenterReportId}`,
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${config.emergency.controlCenterApiKey}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Control center API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      status: data.status || "unknown",
      updatedAt: data.updatedAt || new Date().toISOString(),
    };
  } catch (error) {
    console.error("[Control Center] Failed to get report status:", error);
    throw error;
  }
}

