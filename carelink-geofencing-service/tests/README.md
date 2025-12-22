# 테스트 가이드

이 디렉토리에는 CareLink Geo-fencing Service의 테스트 파일들이 포함되어 있습니다.

## 테스트 실행 방법

### 모든 테스트 실행

```bash
npm test
```

### Watch 모드 (파일 변경 시 자동 재실행)

```bash
npm run test:watch
```

### 커버리지 확인

```bash
npm run test:coverage
```

### 특정 테스트만 실행

```bash
# 특정 파일만 실행
npm test -- engine.test.ts

# 특정 패턴만 실행
npm test -- --testNamePattern="Circle"
```

## 테스트 구조

```
tests/
├── data/                    # 테스트 데이터셋
│   ├── circle_geofences.json
│   ├── polygon_geofences.json
│   ├── location_data_inside.json
│   ├── location_data_outside.json
│   └── edge_cases.json
├── integration/            # 통합 테스트
│   └── geofence-flow.test.ts
└── README.md              # 이 파일

src/
├── lib/
│   └── geofencing/
│       └── __tests__/     # 단위 테스트
│           └── engine.test.ts
└── app/
    └── api/
        └── v1/
            ├── check/
            │   └── __tests__/
            │       └── route.test.ts
            └── geofences/
                └── __tests__/
                    └── route.test.ts
```

## 테스트 종류

### 1. 단위 테스트 (Unit Tests)

**위치:** `src/lib/**/__tests__/*.test.ts`

- Geo-fencing 엔진 로직 테스트
- 유틸리티 함수 테스트
- 순수 함수 테스트

**예시:**
```bash
npm test -- engine.test.ts
```

### 2. API 테스트

**위치:** `src/app/api/**/__tests__/*.test.ts`

- API 엔드포인트 테스트
- 요청/응답 검증
- 에러 처리 테스트

**예시:**
```bash
npm test -- route.test.ts
```

### 3. 통합 테스트 (Integration Tests)

**위치:** `tests/integration/*.test.ts`

- 전체 플로우 테스트
- 실제 API 호출 (서버 실행 필요)
- 데이터베이스 연동 테스트

**실행 전 준비:**
```bash
# 1. 서버 실행 (별도 터미널)
npm run dev

# 2. 테스트 실행
npm test -- integration
```

## 테스트 데이터 사용

테스트 데이터는 `tests/data/` 디렉토리에 있습니다.

```typescript
import circleGeofences from '@/../../../../tests/data/circle_geofences.json';
import locationDataInside from '@/../../../../tests/data/location_data_inside.json';

// 테스트에서 사용
test('should use test data', () => {
  const geofence = circleGeofences[0];
  const location = locationDataInside[0];
  // ...
});
```

## 테스트 작성 가이드

### 기본 구조

```typescript
import { functionToTest } from '../module';

describe('Module Name', () => {
  beforeEach(() => {
    // 각 테스트 전 실행
  });

  it('should do something', () => {
    // 테스트 코드
    expect(result).toBe(expected);
  });
});
```

### Mock 사용

```typescript
// 모듈 모킹
jest.mock('@/lib/geofencing/db', () => ({
  findActiveGeofencesByPatientId: jest.fn(),
}));

// Mock 구현
const { findActiveGeofencesByPatientId } = require('@/lib/geofencing/db');
findActiveGeofencesByPatientId.mockResolvedValue([...]);
```

## 문제 해결

### 테스트가 실행되지 않을 때

1. Jest 설정 확인: `jest.config.js`
2. 테스트 파일 위치 확인: `**/*.test.ts` 또는 `**/__tests__/**/*.ts`
3. 의존성 설치 확인: `npm install`

### Mock이 작동하지 않을 때

1. `jest.mock()`이 `import` 전에 호출되는지 확인
2. Mock 경로가 정확한지 확인
3. `jest.clearAllMocks()` 사용

### 통합 테스트 실패 시

1. 서버가 실행 중인지 확인: `http://localhost:3001`
2. 환경 변수 설정 확인: `.env.local`
3. 데이터베이스 연결 확인

## 참고 문서

- [테스트 가이드](../docs/TESTING_GUIDE.md)
- [테스트 데이터셋 가이드](../docs/TEST_DATASET.md)
- [API 명세서](../docs/API_SPECIFICATION.md)

