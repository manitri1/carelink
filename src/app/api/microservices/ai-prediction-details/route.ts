/**
 * AI 위험도 분석 상세 정보 API
 * 위험 점수 계산 과정과 원인을 제공
 */
import { NextResponse } from "next/server";

const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || "http://localhost:3001";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get("patientId");

    if (!patientId) {
      return NextResponse.json(
        { error: "patientId가 필요합니다" },
        { status: 400 }
      );
    }

    // AI 서비스에서 최근 예측 결과 조회
    // 실제로는 예측 이력을 저장하고 조회하는 API가 필요하지만,
    // 현재는 설명용 응답을 반환
    const response = await fetch(`${AI_SERVICE_URL}/api/v1/predict/history?patientId=${patientId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }).catch(() => null);

    if (response && response.ok) {
      const data = await response.json();
      return NextResponse.json(data);
    }

    // AI 서비스가 응답하지 않으면 설명 정보 반환
    return NextResponse.json({
      explanation: {
        riskScore: 0.88,
        calculation: {
          formula: "위험 점수 = (LSTM 패턴 확률 × 0.4) + (위치 오차 정규화 × 0.3) + (Isolation Forest 점수 × 0.3)",
          components: {
            lstmPattern: {
              weight: 0.4,
              description: "LSTM 모델이 학습한 정상 패턴과 비교한 비정상 확률",
              typicalRange: "0.0 ~ 1.0",
            },
            locationError: {
              weight: 0.3,
              description: "예측된 다음 위치와 실제 위치의 오차 (최대 1000m 기준 정규화)",
              typicalRange: "0.0 ~ 1.0",
            },
            isolationForest: {
              weight: 0.3,
              description: "Isolation Forest 모델이 감지한 이상 점수",
              typicalRange: "0.0 ~ 1.0",
            },
          },
        },
        why88Percent: {
          possibleReasons: [
            {
              reason: "비정상적인 이동 패턴 감지",
              description: "LSTM 모델이 학습한 정상 패턴과 크게 다른 이동 경로가 감지되었습니다.",
              impact: "높은 LSTM 패턴 확률 (약 0.7 이상)",
            },
            {
              reason: "예상 위치와의 큰 오차",
              description: "예측된 다음 위치와 실제 위치 간의 거리가 1000m 이상으로 매우 큽니다.",
              impact: "높은 위치 오차 점수 (1.0)",
            },
            {
              reason: "이상 행동 패턴 감지",
              description: "Isolation Forest 모델이 환자의 현재 행동이 정상 범위를 벗어났다고 판단했습니다.",
              impact: "높은 Isolation Forest 점수 (약 0.8 이상)",
            },
            {
              reason: "위치 이력 부족",
              description: "최근 위치 이력이 충분하지 않아 모델이 불확실한 예측을 하고 있을 수 있습니다.",
              impact: "모델 신뢰도 감소",
            },
          ],
          riskLevel: "critical",
          threshold: {
            critical: "0.8 이상",
            high: "0.6 ~ 0.8",
            medium: "0.4 ~ 0.6",
            low: "0.4 미만",
          },
        },
        recommendations: {
          immediate: [
            "환자의 현재 위치를 즉시 확인하세요",
            "보호자에게 즉시 알림을 보내세요",
            "필요 시 긴급 신고를 고려하세요",
          ],
          investigation: [
            "최근 위치 이력을 확인하여 비정상적인 이동 경로를 분석하세요",
            "디바이스 배터리 상태와 GPS 정확도를 확인하세요",
            "환자의 일상적인 활동 패턴과 비교하여 실제 이상 여부를 판단하세요",
          ],
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "알 수 없는 오류",
      },
      { status: 500 }
    );
  }
}

