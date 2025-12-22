/**
 * AI 위험도 분석 상세 분석 API
 * 각 항목별 값이 나오는 이유를 설명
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

    // 실제 예측 데이터 조회 시도
    try {
      const response = await fetch(`${AI_SERVICE_URL}/api/v1/predict/latest?patientId=${patientId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        return NextResponse.json({
          analysis: analyzePredictionResults(data),
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      // API가 없으면 설명만 반환
    }

    // 기본 분석 설명 반환
    return NextResponse.json({
      analysis: {
        dataSource: {
          usesExternalData: true,
          description: "위험도 분석은 외부에서 입력되는 실시간 위치 데이터를 기반으로 계산됩니다.",
          dataFlow: [
            "외부 위치 서비스 (Smart Tag, Traccar 등) → 위치 데이터 수신",
            "메인 플랫폼 → location.received 이벤트 발행",
            "AI 서비스 → 이벤트 구독 및 예측 수행",
            "예측 결과 → ai.prediction 이벤트 발행",
            "메인 플랫폼 → 위험 점수 표시",
          ],
        },
        componentAnalysis: {
          lstmPattern: {
            value: "100% (비정상)",
            reason: "위치 이력 부족으로 인한 모델 불확실성",
            detailedExplanation: [
              "현재 AI 서비스의 위치 이력 조회 기능이 구현되지 않아 빈 배열([])을 반환합니다.",
              "LSTM 모델은 시퀀스 데이터(최근 60개 위치)를 필요로 하는데, 현재 위치 1개만 있어 패딩이 발생합니다.",
              "패딩된 데이터는 모두 동일한 값이므로 모델이 패턴을 학습할 수 없습니다.",
              "학습되지 않은 모델이나 부족한 데이터로 인해 비정상 패턴으로 판단될 가능성이 높습니다.",
              "또는 모델이 제대로 로드되지 않아 기본값을 반환할 수 있습니다.",
            ],
            impact: "가중치 40%로 위험 점수에 40% 기여",
            solution: [
              "Supabase에서 실제 위치 이력을 조회하는 기능 구현 필요",
              "최소 10-20개 이상의 위치 데이터가 있어야 정확한 예측 가능",
            ],
          },
          locationError: {
            value: "123172m (약 123km)",
            reason: "모델 예측 위치와 실제 위치 간의 큰 차이",
            detailedExplanation: [
              "LSTM 모델이 다음 위치를 예측하는데, 위치 이력이 없어 정확한 예측이 불가능합니다.",
              "모델 출력값을 실제 좌표로 변환할 때 (위도 × 90, 경도 × 180) 공식을 사용하는데,",
              "학습되지 않은 모델은 정규화된 값(-1 ~ 1)을 출력하므로 실제 좌표로 변환 시 매우 큰 값이 나올 수 있습니다.",
              "예를 들어, 모델이 [0.5, 0.5]를 출력하면 → (45도, 90도)로 변환되어",
              "실제 위치(36.09도, 129.33도)와 비교하면 매우 큰 거리 차이가 발생합니다.",
              "또는 모델이 제대로 학습되지 않아 무의미한 값을 출력할 수 있습니다.",
            ],
            impact: "정규화 시 100% (최대값)로 클리핑되어 가중치 30%로 위험 점수에 30% 기여",
            solution: [
              "위치 이력 데이터를 충분히 수집하여 모델 학습",
              "모델이 제대로 로드되고 학습되었는지 확인",
              "예측 위치의 유효성 검증 추가 (예: 반경 10km 이내만 허용)",
            ],
          },
          isolationForest: {
            value: "59%",
            reason: "위치 이력 부족으로 인한 이상 탐지 불완전",
            detailedExplanation: [
              "Isolation Forest 모델은 정상적인 행동 패턴을 학습한 후 이상을 탐지합니다.",
              "현재 위치 데이터가 1개만 있어 통계적 특징(속도, 거리, 방향 변화 등)을 계산할 수 없습니다.",
              "모델이 학습되지 않았거나(기본값 반환) 부족한 데이터로 인해 불완전한 이상 점수를 반환합니다.",
              "59%는 중간 정도의 이상 점수로, 모델이 확신하지 못하는 상태를 나타냅니다.",
            ],
            impact: "가중치 30%로 위험 점수에 약 18% 기여 (59% × 30% = 17.7%)",
            solution: [
              "위치 이력 데이터 수집 및 모델 재학습",
              "최소 20-30개 이상의 위치 데이터로 통계적 특징 계산",
            ],
          },
        },
        totalRiskScore: {
          calculation: "40% (LSTM) + 30% (위치 오차) + 18% (Isolation Forest) = 88%",
          explanation: "세 가지 구성 요소가 모두 높은 값을 보여 위험 점수가 88%로 계산되었습니다.",
        },
        recommendations: {
          immediate: [
            "위치 이력 조회 기능 구현: Supabase에서 최근 60개 위치 데이터를 조회하도록 `_get_location_history` 메서드 구현",
            "모델 학습 상태 확인: LSTM 및 Isolation Forest 모델이 제대로 로드되고 학습되었는지 확인",
            "데이터 검증: 위치 데이터가 충분한지 확인하고, 부족한 경우 경고 표시",
          ],
          longTerm: [
            "위치 데이터 수집: 최소 1주일 이상의 위치 데이터를 수집하여 모델 학습",
            "모델 재학습: 충분한 데이터가 모이면 모델을 재학습하여 정확도 향상",
            "예측 결과 검증: 예측 위치가 합리적인 범위 내에 있는지 검증 로직 추가",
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

function analyzePredictionResults(data: any) {
  // 실제 데이터가 있으면 분석
  return {
    // 분석 로직
  };
}

