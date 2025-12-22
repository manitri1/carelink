/**
 * Next.js Instrumentation
 * 서버 시작 시 자동으로 실행됩니다.
 * 
 * 시뮬레이터 디바이스의 위치 데이터 수집을 자동으로 시작합니다.
 * 
 * 환경 변수 SIMULATOR_DIRECT_SEND=true인 경우:
 * - 시뮬레이터가 직접 전송하는 방식 사용 (폴링 비활성화)
 * - CareLink 서버는 폴링하지 않음
 * 
 * 환경 변수 SIMULATOR_DIRECT_SEND=false 또는 미설정인 경우:
 * - 기존 폴링 방식 유지
 * - CareLink 서버가 시뮬레이터 API를 주기적으로 폴링
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // 환경 변수로 폴링 방식 제어
    // SIMULATOR_DIRECT_SEND=true: 시뮬레이터가 직접 전송 (폴링 비활성화)
    // SIMULATOR_DIRECT_SEND=false 또는 미설정: 기존 폴링 방식 유지
    if (process.env.SIMULATOR_DIRECT_SEND !== 'true') {
      try {
        const { startPollingForAllDevices } = await import('@/lib/simulator/location-collector');
        
        console.log('[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 시작...');
        await startPollingForAllDevices();
        console.log('[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 완료');
      } catch (error) {
        console.error('[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 실패:', error);
      }
    } else {
      console.log('[Instrumentation] 시뮬레이터는 직접 전송 방식을 사용합니다. 폴링 비활성화됨.');
    }
  }
}

