# 테스트 데이터셋

이 디렉토리에는 CareLink Geo-fencing Service의 테스트 데이터셋이 포함되어 있습니다.

## 데이터셋 구성

| 파일명 | 설명 | 샘플 수 |
|--------|------|---------|
| `circle_geofences.json` | Circle 타입 Geo-fence 데이터 | 10개 |
| `polygon_geofences.json` | Polygon 타입 Geo-fence 데이터 | 10개 |
| `location_data_inside.json` | Geo-fence 내부 위치 데이터 | 20개 |
| `location_data_outside.json` | Geo-fence 외부 위치 데이터 | 20개 |
| `edge_cases.json` | 엣지 케이스 데이터 | 10개 |

## 생성 방법

다음 명령어로 테스트 데이터셋을 생성할 수 있습니다:

### Windows

**방법 1: npm 스크립트 사용 (권장)**
```powershell
npm run generate:test-data
```

**방법 2: tsx 직접 실행**
```powershell
npx tsx scripts/generate_test_data.ts
```

### Linux/Mac

**방법 1: npm 스크립트 사용 (권장)**
```bash
npm run generate:test-data
```

**방법 2: tsx 직접 실행**
```bash
npx tsx scripts/generate_test_data.ts
```

## 데이터 형식

### Circle Geo-fence

```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "집 (Circle)",
  "type": "circle",
  "geometry": {
    "type": "Point",
    "coordinates": [126.978, 37.5665]
  },
  "isActive": true,
  "bufferDistance": 10,
  "radius": 100
}
```

### Polygon Geo-fence

```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "집 (Polygon)",
  "type": "polygon",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[
      [126.977, 37.5655],
      [126.979, 37.5655],
      [126.979, 37.5675],
      [126.977, 37.5675],
      [126.977, 37.5655]
    ]]
  },
  "isActive": true,
  "bufferDistance": 10
}
```

### 위치 데이터

```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "latitude": 37.5665,
  "longitude": 126.9780,
  "accuracy": 10.0,
  "expectedExited": false,
  "description": "Circle 중심"
}
```

## 사용 예시

### TypeScript/JavaScript에서 데이터 로드

```typescript
import { readFileSync } from 'fs';
import { join } from 'path';

// Circle Geo-fence 데이터 로드
const circleGeofences = JSON.parse(
  readFileSync(join(__dirname, 'circle_geofences.json'), 'utf-8')
);

// 위치 데이터 로드
const locationDataInside = JSON.parse(
  readFileSync(join(__dirname, 'location_data_inside.json'), 'utf-8')
);

// 첫 번째 Circle Geo-fence 사용
const firstCircle = circleGeofences[0];

// 첫 번째 내부 위치 데이터 사용
const firstLocation = locationDataInside[0];
```

### API 테스트에서 사용

```typescript
import circleGeofences from './data/circle_geofences.json';
import locationDataInside from './data/location_data_inside.json';

// Geo-fence 생성 테스트
test('should create circle geofence', async () => {
  const response = await fetch('http://localhost:3001/api/v1/geofences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(circleGeofences[0]),
  });
  
  expect(response.status).toBe(201);
});

// 위치 이탈 체크 테스트
test('should check location exit', async () => {
  const location = locationDataInside[0];
  const response = await fetch('http://localhost:3001/api/v1/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patientId: location.patientId,
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
    }),
  });
  
  const data = await response.json();
  expect(data.exited).toBe(location.expectedExited);
});
```

### PowerShell에서 사용

```powershell
# Circle Geo-fence 생성
$circleData = Get-Content tests/data/circle_geofences.json | ConvertFrom-Json
$firstCircle = $circleData[0]

Invoke-RestMethod -Uri "http://localhost:3001/api/v1/geofences" `
    -Method Post -ContentType "application/json" `
    -Body ($firstCircle | ConvertTo-Json -Depth 10)

# 위치 이탈 체크
$locationData = Get-Content tests/data/location_data_inside.json | ConvertFrom-Json
$firstLocation = $locationData[0]

$checkBody = @{
    patientId = $firstLocation.patientId
    latitude = $firstLocation.latitude
    longitude = $firstLocation.longitude
    accuracy = $firstLocation.accuracy
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3001/api/v1/check" `
    -Method Post -ContentType "application/json" -Body $checkBody
```

## 데이터 설명

### Circle Geo-fence

- **반경 범위**: 30m ~ 1000m
- **버퍼 거리**: 5m ~ 30m
- **위치**: 서울 주요 지역 (서울시청, 명동, 강남역, 홍대입구역 등)

### Polygon Geo-fence

- **형태**: 사각형, 삼각형, 5각형, 6각형, 불규칙한 다각형
- **버퍼 거리**: 8m ~ 20m
- **위치**: 서울 주요 지역

### 위치 데이터 (경계 내)

- **위치**: Geo-fence 내부의 다양한 위치
- **정확도**: 주로 10m
- **예상 결과**: `exited: false`

### 위치 데이터 (경계 밖)

- **위치**: Geo-fence 외부의 다양한 위치
- **정확도**: 주로 10m
- **예상 결과**: `exited: true`

### 엣지 케이스

- **낮은 정확도**: 50m ~ 100m
- **경계 근처**: 버퍼 거리 및 정확도 고려
- **정확도 누락**: 기본값 사용
- **매우 먼 거리**: 500m 이상

## 참고 문서

- [테스트 데이터셋 가이드](../../docs/TEST_DATASET.md)
- [API 명세서](../../docs/API_SPECIFICATION.md)
- [테스트 가이드](../../docs/TESTING_GUIDE.md)
- [테스트 보고서](../../docs/TEST_REPORT.md)

