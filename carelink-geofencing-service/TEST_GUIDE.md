# 테스트 실행 가이드

CareLink Geo-fencing Service의 테스트를 실행하는 방법입니다.

## 빠른 시작

### 1. 단위 테스트 실행

```bash
npm test
```

모든 단위 테스트와 API 테스트가 실행됩니다.

### 2. Watch 모드

파일 변경 시 자동으로 테스트가 재실행됩니다.

```bash
npm run test:watch
```

### 3. 커버리지 확인

```bash
npm run test:coverage
```

## 테스트 종류

### 단위 테스트 (Unit Tests)

**위치:** `src/lib/**/__tests__/*.test.ts`

Geo-fencing 엔진의 로직을 테스트합니다.

```bash
# 특정 테스트만 실행
npm test -- engine.test.ts
```

**예시 테스트:**
- Circle 타입 이탈 감지
- Polygon 타입 이탈 감지
- 버퍼 거리 및 정확도 고려
- 여러 Geo-fence 동시 체크

### API 테스트

**위치:** `src/app/api/**/__tests__/*.test.ts`

API 엔드포인트를 테스트합니다.

```bash
# 특정 API 테스트만 실행
npm test -- route.test.ts
```

**예시 테스트:**
- Geo-fence 생성/조회/수정/삭제
- 위치 이탈 체크
- 에러 처리
- 유효성 검증

### 통합 테스트 (Integration Tests)

**위치:** `tests/integration/*.test.ts`

실제 서버를 실행한 상태에서 전체 플로우를 테스트합니다.

**실행 방법:**

1. **서버 실행** (별도 터미널):
```bash
npm run dev
```

2. **테스트 실행**:
```bash
npm test -- integration
```

또는 직접 실행:
```bash
npx jest tests/integration
```

**주의:** 통합 테스트는 실제 서버가 실행 중이어야 합니다.

## 테스트 데이터 사용

테스트 데이터는 `tests/data/` 디렉토리에 있습니다.

```typescript
import circleGeofences from '@/../../../../tests/data/circle_geofences.json';
import locationDataInside from '@/../../../../tests/data/location_data_inside.json';
```

## 문제 해결

### 테스트가 실행되지 않을 때

1. **의존성 설치 확인:**
```bash
npm install
```

2. **Jest 설정 확인:**
- `jest.config.js` 파일 존재 확인
- `jest.setup.js` 파일 존재 확인

### Mock이 작동하지 않을 때

1. `jest.mock()`이 `import` 전에 호출되는지 확인
2. `jest.clearAllMocks()` 사용

### Turf.js 관련 오류

Turf.js는 ESM 모듈이므로 `transformIgnorePatterns`에 포함되어 있습니다.
문제가 발생하면 `jest.config.js`의 `transformIgnorePatterns`를 확인하세요.

## 테스트 작성 예시

### 기본 테스트 구조

```typescript
import { functionToTest } from '../module';

describe('Module Name', () => {
  beforeEach(() => {
    // 각 테스트 전 실행
  });

  it('should do something', () => {
    const result = functionToTest();
    expect(result).toBe(expected);
  });
});
```

### Mock 사용 예시

```typescript
// 모듈 모킹
jest.mock('@/lib/geofencing/db', () => ({
  findActiveGeofencesByPatientId: jest.fn(),
}));

// Mock 구현
const { findActiveGeofencesByPatientId } = require('@/lib/geofencing/db');
findActiveGeofencesByPatientId.mockResolvedValue([...]);
```

## 참고 문서

- [테스트 가이드](./docs/TESTING_GUIDE.md) - 상세한 테스트 작성 가이드
- [테스트 데이터셋 가이드](./docs/TEST_DATASET.md) - 테스트 데이터 사용법
- [API 명세서](./docs/API_SPECIFICATION.md) - API 엔드포인트 상세 정보

