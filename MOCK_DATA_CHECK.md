# 목업 데이터 사용 현황 확인 결과

**확인 일시:** 2025년 1월  
**목적:** 스마트 태그 연결 상태에서 목업 데이터 사용 여부 확인

---

## 📋 발견된 목업 데이터 사용 위치

### 1. Dashboard 알림 데이터 (목업 사용 중) ⚠️

**파일:** `carelink/src/app/dashboard/page.tsx` (78-79줄)

**현재 상태:**
```typescript
useEffect(() => {
  // 임시 알림 데이터 (실제로는 API에서 가져와야 함)
  const mockAlerts: Alert[] = [];
  setAlerts(mockAlerts);
}, []);
```

**문제점:**
- 실제 API를 호출하지 않고 빈 배열로 설정
- 주석에 "실제로는 API에서 가져와야 함"이라고 명시되어 있음
- Geo-fencing 서비스의 `fetchGeofenceAlerts` API 함수가 존재하지만 사용되지 않음

**해결 방법:**
- `fetchGeofenceAlerts` API를 호출하여 실제 알림 데이터를 가져오도록 수정 필요
- 또는 내부 API 엔드포인트(`/api/alerts`)를 생성하여 사용

---

### 2. Supabase 더미 클라이언트 (Fallback용, 실제 사용 안 함) ✅

**파일:** `carelink/src/lib/supabase/server.ts` (15줄)

**현재 상태:**
```typescript
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('[Supabase] 환경 변수가 설정되지 않았습니다. 인메모리 DB를 사용합니다.');
  // 더미 클라이언트 반환 (실제로는 사용되지 않음)
  return createClient('https://dummy.supabase.co', 'dummy-key', {
    // ...
  });
}
```

**상태:**
- Supabase 환경 변수가 없을 때만 사용되는 fallback
- 실제로는 `db.ts`에서 인메모리 DB로 자동 전환됨
- **문제 없음** - 의도된 동작

---

### 3. 인메모리 데이터베이스 (Fallback용) ✅

**파일:** `carelink/src/lib/location/db-memory.ts`

**현재 상태:**
- Supabase 환경 변수가 없을 때만 사용됨
- `db.ts`에서 환경 변수에 따라 자동 선택됨

**확인 방법:**
```typescript
// carelink/src/lib/location/db.ts
const USE_SUPABASE = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL && 
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

if (USE_SUPABASE) {
  dbModule = require('./db-supabase');
} else {
  dbModule = require('./db-memory');
}
```

**상태:**
- Supabase 환경 변수가 설정되어 있으면 실제 DB 사용
- **스마트 태그가 연결되어 있다면 Supabase를 사용해야 함**
- `.env.local` 파일에 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_ANON_KEY`가 설정되어 있는지 확인 필요

---

## ✅ 실제 API를 사용하는 부분

### SmartThings API 통합
- `carelink/src/lib/smartthings/api.ts` - 실제 SmartThings API 호출
- `carelink/src/lib/smartthings/sync.ts` - 실제 기기 동기화
- `carelink/src/app/api/webhooks/smartthings/route.ts` - 실제 웹훅 수신

### 위치 데이터 저장
- `carelink/src/lib/location/db-supabase.ts` - Supabase에 실제 위치 데이터 저장
- `carelink/src/app/api/location/receive/route.ts` - 실제 위치 데이터 수신

### Geo-fencing 서비스
- `carelink/src/lib/geofencing/alerts-api.ts` - 실제 Geo-fencing 서비스 API 호출 (하지만 Dashboard에서 사용되지 않음)

---

## 🔧 수정 필요 사항

### 우선순위 1: Dashboard 알림 데이터 API 연동

**파일:** `carelink/src/app/dashboard/page.tsx`

**수정 내용:**
1. `fetchGeofenceAlerts` API 함수 import
2. `useEffect`에서 실제 API 호출
3. 선택된 환자 ID에 따라 알림 필터링

**예시 코드:**
```typescript
import { fetchGeofenceAlerts } from '@/lib/geofencing/alerts-api';

useEffect(() => {
  const loadAlerts = async () => {
    if (!selectedPatientId) {
      setAlerts([]);
      return;
    }

    try {
      const geofenceAlerts = await fetchGeofenceAlerts(selectedPatientId);
      // GeofenceAlert를 Alert 형식으로 변환
      const alerts: Alert[] = geofenceAlerts.map(alert => ({
        id: alert.id,
        type: alert.alertType === 'exit' ? 'warning' : 'info',
        title: alert.alertType === 'exit' ? '지오펜스 이탈' : '지오펜스 진입',
        message: `${alert.distance.toFixed(0)}m 거리에서 감지됨`,
        timestamp: new Date(alert.timestamp),
        read: false,
      }));
      setAlerts(alerts);
    } catch (error) {
      console.error('[Dashboard] 알림 로드 실패:', error);
      setAlerts([]);
    }
  };

  loadAlerts();
}, [selectedPatientId]);
```

---

## 📝 확인 사항

### Supabase 환경 변수 설정 확인

스마트 태그가 연결되어 있다면 다음 환경 변수가 설정되어 있어야 합니다:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

**확인 방법:**
1. `.env.local` 파일 확인
2. `carelink/src/lib/location/db.ts`의 `USE_SUPABASE` 값 확인
3. 실제로 `db-supabase` 모듈이 로드되는지 확인

---

## 📊 요약

| 항목 | 상태 | 우선순위 | 비고 |
|------|------|----------|------|
| Dashboard 알림 데이터 | ❌ 목업 사용 중 | 높음 | 실제 API로 교체 필요 |
| Supabase 더미 클라이언트 | ✅ Fallback용 | 낮음 | 문제 없음 |
| 인메모리 DB | ✅ Fallback용 | 낮음 | Supabase 설정 확인 필요 |
| SmartThings API | ✅ 실제 API 사용 | - | 문제 없음 |
| 위치 데이터 저장 | ✅ 실제 DB 사용 | - | Supabase 설정 확인 필요 |

---

## 🎯 다음 단계

1. **Dashboard 알림 데이터 API 연동** (우선순위 높음)
2. **Supabase 환경 변수 확인** (스마트 태그 연결 시 필수)
3. **Geo-fencing 서비스 실행 상태 확인** (알림 데이터를 위해 필요)

