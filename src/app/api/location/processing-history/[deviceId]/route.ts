import { NextRequest, NextResponse } from 'next/server';
import { processingHistoryStore } from '@/lib/location/utils/processing-history-store';

/**
 * 위치 데이터 처리 이력 조회 API
 * 트래킹 테스트 화면에서 외부에서 들어오는 데이터 처리 과정을 모니터링하기 위해 사용됩니다.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '10', 10);

    // 처리 이력 조회
    const history = processingHistoryStore.getHistory(deviceId, limit);
    
    // 현재 처리 중인 단계 조회
    const currentProcessing = processingHistoryStore.getCurrentProcessing(deviceId);
    
    // 통계 조회
    const statistics = processingHistoryStore.getStatistics(deviceId);

    return NextResponse.json({
      history,
      currentProcessing,
      statistics,
    }, { status: 200 });
  } catch (error) {
    console.error('[Processing History API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '처리 이력 조회 실패',
      },
      { status: 500 }
    );
  }
}

