# 학습/테스트 데이터 생성 앱 설계서

**프로젝트명:** CareLink AI Service - 데이터 생성 앱  
**버전:** 1.0.0  
**작성일:** 2025년 1월  
**작성자:** CareLink 개발팀

---

## 📋 목차

1. [개요](#1-개요)
2. [현재 상태 분석](#2-현재-상태-분석)
3. [요구사항 분석](#3-요구사항-분석)
4. [시스템 설계](#4-시스템-설계)
5. [기능 설계](#5-기능-설계)
6. [데이터 형식 설계](#6-데이터-형식-설계)
7. [구현 계획](#7-구현-계획)
8. [기술 스택](#8-기술-스택)

---

## 1. 개요

### 1.1 목적

현재 GPS 트랙커 앱(지도에 마커를 만들어 GPS 위치 궤적을 시뮬레이션하는 앱)을 확장하여 AI 모델 학습 및 테스트용 데이터를 생성하는 전문 도구로 발전시킵니다.

### 1.2 목표

- **다양한 패턴 생성**: 정상, 비정상, 배회 패턴 등 다양한 시나리오 생성
- **학습 데이터 형식 지원**: AI 모델 학습에 바로 사용 가능한 형식으로 데이터 생성
- **대량 데이터 생성**: 수천~수만 개의 시퀀스 데이터를 효율적으로 생성
- **라벨링 자동화**: 생성 시점에 정확한 라벨 자동 부여
- **데이터 검증**: 생성된 데이터의 품질 자동 검증

### 1.3 기대 효과

- 초기 모델 학습을 위한 충분한 데이터 즉시 확보
- 다양한 엣지 케이스 시나리오 생성 가능
- 실제 데이터 수집 전에도 모델 개발 및 테스트 가능
- 데이터 생성 시간 단축 (수개월 → 수일)

---

## 2. 현재 상태 분석

### 2.1 현재 GPS 트랙커 앱 기능

**기존 기능 (추정)**
- 지도에 마커 배치
- 마커 간 경로 생성
- GPS 위치 궤적 시뮬레이션
- 실시간 위치 데이터 생성
- 지도에 궤적 시각화

**현재 제한사항**
- 단순 시뮬레이션에 그침
- 학습 데이터 형식 미지원
- 대량 데이터 생성 기능 부재
- 라벨링 기능 없음
- 다양한 패턴 생성 기능 부재

### 2.2 관련 시스템

**CareLink AI Service**
- 학습 데이터 형식: JSON (시퀀스 단위)
- 필요한 데이터: 정상/비정상/배회 패턴
- 시퀀스 길이: 60개 포인트 (기본값)

**기존 시뮬레이터 스크립트**
- `scripts/generate_training_data.py`: Python 기반 데이터 생성
- 다양한 패턴 생성 기능 있음
- 웹 UI 없음

---

## 3. 요구사항 분석

### 3.1 기능 요구사항

#### 3.1.1 핵심 기능

1. **지도 기반 경로 생성**
   - 지도에 마커 클릭하여 경로 생성
   - 드래그하여 경로 수정
   - 경로 저장 및 불러오기

2. **다양한 패턴 생성**
   - 정상 패턴: 집 주변 반경 500m 이내 순환 이동
   - 비정상 패턴: 집에서 멀리 떨어진 위치, 급격한 방향 변화
   - 배회 패턴: 반복적인 이동, 불규칙한 경로

3. **환자 페르소나 기반 생성**
   - 페르소나 정의 (나이, 치매 단계, 생활 패턴 등)
   - 페르소나별 이동 패턴 특성 반영
   - 페르소나 템플릿 관리
   - 페르소나별 통계 및 분석

4. **자동 시퀀스 생성**
   - 경로를 따라 자동으로 위치 포인트 생성
   - 설정 가능한 샘플링 간격 (1~30초)
   - 속도, 방향, 정확도 자동 계산
   - 페르소나 기반 파라미터 자동 조정

5. **라벨링 자동화**
   - 패턴 타입에 따라 자동 라벨 부여
   - 정상/비정상/배회 자동 분류
   - 페르소나 정보 포함

6. **대량 데이터 생성**
   - 배치 생성: 여러 시퀀스 한 번에 생성
   - 페르소나 기반 배치 생성: 페르소나별 데이터 생성
   - 템플릿 기반 생성: 미리 정의된 패턴 템플릿 사용
   - 랜덤 생성: 파라미터 범위 내 랜덤 시퀀스 생성

7. **연속 데이터셋 생성**
   - 며칠~몇 주에 걸친 연속 데이터 생성
   - 일일 루틴 기반 자동 생성
   - 요일별 패턴 변화 반영
   - 이벤트 기반 변화 (병원 방문, 가족 방문 등)
   - 진행 모델 (치매 진행, 건강 상태 변화)
   - 일관된 패턴 유지

8. **데이터 내보내기**
   - 학습 데이터 형식 (JSON)으로 내보내기
   - AI Service 호환 형식
   - 페르소나 메타데이터 포함
   - 연속 데이터셋 형식 지원
   - 파일 다운로드 또는 API 전송

#### 3.1.2 부가 기능

1. **데이터 검증**
   - 생성된 데이터 품질 검증
   - 통계 정보 표시
   - 시각화 (분포 그래프 등)

2. **템플릿 관리**
   - 패턴 템플릿 저장
   - 템플릿 불러오기
   - 템플릿 편집
   - 페르소나 템플릿 관리

3. **시각화**
   - 지도에 생성된 경로 표시
   - 통계 대시보드
   - 데이터 분포 차트

### 3.2 비기능 요구사항

- **성능**: 1000개 시퀀스 생성 시 1분 이내
- **사용성**: 직관적인 UI/UX
- **확장성**: 새로운 패턴 타입 추가 용이
- **호환성**: AI Service 데이터 형식과 완전 호환

---

## 4. 시스템 설계

### 4.1 아키텍처 개요

```
┌─────────────────────────────────────────┐
│      데이터 생성 앱 (Web UI)              │
│      /data-generator                      │
│                                           │
│  ┌─────────────────────────────────────┐  │
│  │  지도 컴포넌트 (Leaflet)            │  │
│  │  - 마커 배치                        │  │
│  │  - 경로 생성                        │  │
│  │  - 시각화                           │  │
│  └─────────────────────────────────────┘  │
│                                           │
│  ┌─────────────────────────────────────┐  │
│  │  패턴 생성 엔진                     │  │
│  │  - 정상 패턴 생성                  │  │
│  │  - 비정상 패턴 생성                │  │
│  │  - 배회 패턴 생성                  │  │
│  └─────────────────────────────────────┘  │
│                                           │
│  ┌─────────────────────────────────────┐  │
│  │  데이터 변환기                      │  │
│  │  - 시퀀스 생성                      │  │
│  │  - 라벨링                          │  │
│  │  - 형식 변환                       │  │
│  └─────────────────────────────────────┘  │
└──────────────┬──────────────────────────┘
               │
               │ API 호출
               │
┌──────────────▼──────────────────────────┐
│      API 엔드포인트                       │
│      /api/data-generator/*               │
│                                           │
│  - 경로 생성                              │
│  - 시퀀스 생성                            │
│  - 데이터 검증                           │
│  - 파일 다운로드                         │
└──────────────┬──────────────────────────┘
               │
               │ 데이터 저장
               │
┌──────────────▼──────────────────────────┐
│      파일 시스템 / 다운로드               │
│      - JSON 파일                         │
│      - 학습 데이터 형식                  │
└─────────────────────────────────────────┘
```

### 4.2 컴포넌트 구조

```
data-generator/
├── app/
│   └── data-generator/
│       └── page.tsx                    # 메인 페이지
├── components/
│   └── data-generator/
│       ├── map-editor.tsx              # 지도 편집기
│       ├── pattern-selector.tsx         # 패턴 선택기
│       ├── persona-selector.tsx         # 페르소나 선택기
│       ├── persona-editor.tsx          # 페르소나 편집기
│       ├── sequence-generator.tsx       # 시퀀스 생성기
│       ├── batch-generator.tsx          # 배치 생성기
│       ├── continuous-generator.tsx     # 연속 데이터셋 생성기
│       ├── event-editor.tsx             # 이벤트 편집기
│       ├── progression-editor.tsx      # 진행 모델 편집기
│       ├── data-validator.tsx           # 데이터 검증기
│       ├── persona-statistics.tsx      # 페르소나 통계
│       └── export-panel.tsx            # 내보내기 패널
├── lib/
│   └── data-generator/
│       ├── pattern-generators.ts        # 패턴 생성 로직
│       ├── persona-generators.ts        # 페르소나 기반 생성 로직
│       ├── continuous-generators.ts      # 연속 데이터셋 생성 로직
│       ├── event-generators.ts          # 이벤트 기반 생성 로직
│       ├── progression-models.ts        # 진행 모델 로직
│       ├── sequence-builder.ts          # 시퀀스 빌더
│       ├── labeler.ts                   # 라벨링 로직
│       ├── validator.ts                 # 검증 로직
│       └── persona-templates.ts         # 페르소나 템플릿
└── app/
    └── api/
        └── data-generator/
            ├── generate/route.ts        # 시퀀스 생성 API
            ├── generate-persona/route.ts # 페르소나 기반 생성 API
            ├── generate-continuous/route.ts # 연속 데이터셋 생성 API
            ├── validate/route.ts        # 데이터 검증 API
            ├── validate-continuous/route.ts # 연속 데이터셋 검증 API
            ├── personas/route.ts        # 페르소나 관리 API
            ├── events/route.ts          # 이벤트 관리 API
            └── export/route.ts          # 데이터 내보내기 API
```

---

## 5. 기능 설계

### 5.1 지도 기반 경로 생성

#### 5.1.1 마커 배치 및 경로 생성

**기능**
- 지도 클릭 시 마커 추가
- 마커 드래그하여 위치 변경
- 마커 간 자동 경로 연결
- 경로 편집 (마커 삭제, 순서 변경)

**UI 구성**
```
┌─────────────────────────────────┐
│  [지도 영역]                      │
│                                   │
│  🟢 ──── 🟢 ──── 🟢              │
│  시작    중간    끝               │
│                                   │
│  [경로 편집 도구]                 │
│  - 마커 추가                      │
│  - 마커 삭제                      │
│  - 경로 수정                      │
└─────────────────────────────────┘
```

**상태 관리**
```typescript
interface Route {
  id: string;
  markers: Marker[];
  path: PathPoint[];
  patternType: 'normal' | 'anomaly' | 'wandering';
}

interface Marker {
  id: string;
  lat: number;
  lng: number;
  order: number;
}

interface PathPoint {
  lat: number;
  lng: number;
  timestamp: Date;
}
```

#### 5.1.2 경로 설정

**설정 항목**
- 시작 위치 (위도/경도)
- 샘플링 간격 (1~30초)
- 이동 속도 (0.5~10 m/s)
- 위치 정확도 (5~100m)
- 배터리 레벨 (0~100%)

### 5.2 패턴 생성 엔진

#### 5.2.1 정상 패턴 생성

**알고리즘**
```typescript
function generateNormalPattern(config: NormalPatternConfig): Sequence {
  const {
    baseLocation,      // 기준 위치 (집)
    radius,            // 반경 (0~500m)
    duration,          // 지속 시간
    samplingInterval,  // 샘플링 간격
  } = config;
  
  // 원형 경로 생성 (집 주변 순환)
  const points = [];
  const numPoints = Math.floor(duration / samplingInterval);
  
  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * 2 * Math.PI;
    const distance = radius * (0.5 + Math.random() * 0.5); // 반경 내 랜덤
    const lat = baseLocation.lat + (distance / 111000) * Math.cos(angle);
    const lng = baseLocation.lng + (distance / 111000) * Math.sin(angle);
    
    points.push({
      latitude: lat,
      longitude: lng,
      speed: 0.5 + Math.random() * 1.5, // 0.5~2.0 m/s
      timestamp: new Date(startTime + i * samplingInterval * 1000),
    });
  }
  
  return {
    locations: points,
    label: 'normal',
  };
}
```

**특징**
- 집 주변 반경 500m 이내
- 보행 속도 (0.5~2.0 m/s)
- 규칙적인 시간대
- 부드러운 경로

#### 5.2.2 비정상 패턴 생성

**알고리즘**
```typescript
function generateAnomalyPattern(config: AnomalyPatternConfig): Sequence {
  const {
    baseLocation,
    minDistance,       // 최소 거리 (≥ 1km)
    duration,
    samplingInterval,
  } = config;
  
  const points = [];
  const numPoints = Math.floor(duration / samplingInterval);
  let currentLocation = baseLocation;
  
  for (let i = 0; i < numPoints; i++) {
    // 급격한 방향 변화 (≥ 90도)
    const headingChange = 90 + Math.random() * 90;
    const distance = 10 + Math.random() * 50; // 10~60m 이동
    
    // 집에서 멀리 떨어진 위치로 이동
    const direction = Math.random() * 2 * Math.PI;
    const lat = currentLocation.lat + (distance / 111000) * Math.cos(direction);
    const lng = currentLocation.lng + (distance / 111000) * Math.sin(direction);
    
    // 집에서의 거리 확인
    const distanceFromHome = calculateDistance(baseLocation, { lat, lng });
    if (distanceFromHome < minDistance) {
      // 집에서 멀리 이동
      const awayDirection = Math.atan2(
        lat - baseLocation.lat,
        lng - baseLocation.lng
      );
      const awayDistance = minDistance - distanceFromHome + 100;
      currentLocation = {
        lat: baseLocation.lat + (awayDistance / 111000) * Math.cos(awayDirection),
        lng: baseLocation.lng + (awayDistance / 111000) * Math.sin(awayDirection),
      };
    } else {
      currentLocation = { lat, lng };
    }
    
    points.push({
      latitude: currentLocation.lat,
      longitude: currentLocation.lng,
      speed: 2.0 + Math.random() * 3.0, // 2.0~5.0 m/s (비정상 속도)
      heading: (headingChange + (i * 30)) % 360,
      timestamp: new Date(startTime + i * samplingInterval * 1000),
    });
  }
  
  return {
    locations: points,
    label: 'anomaly',
  };
}
```

**특징**
- 집에서 멀리 떨어진 위치 (≥ 1km)
- 급격한 방향 변화 (≥ 90도)
- 비정상적인 속도 (≥ 5 m/s 또는 ≤ 0.1 m/s)
- 불규칙한 경로

#### 5.2.3 배회 패턴 생성

**알고리즘**
```typescript
function generateWanderingPattern(config: WanderingPatternConfig): Sequence {
  const {
    baseLocation,
    radius,
    duration,
    samplingInterval,
  } = config;
  
  const points = [];
  const numPoints = Math.floor(duration / samplingInterval);
  let currentLocation = baseLocation;
  
  // 반복적인 경로 생성
  const pathSegments = [
    { direction: 0, distance: radius },
    { direction: 90, distance: radius },
    { direction: 180, distance: radius },
    { direction: 270, distance: radius },
  ];
  
  for (let i = 0; i < numPoints; i++) {
    const segmentIndex = i % pathSegments.length;
    const segment = pathSegments[segmentIndex];
    
    // 같은 경로 반복
    const lat = baseLocation.lat + 
      (segment.distance / 111000) * Math.cos(segment.direction * Math.PI / 180);
    const lng = baseLocation.lng + 
      (segment.distance / 111000) * Math.sin(segment.direction * Math.PI / 180);
    
    // 약간의 랜덤 노이즈 추가
    const noise = (Math.random() - 0.5) * 0.0001; // 약 10m 노이즈
    currentLocation = {
      lat: lat + noise,
      lng: lng + noise,
    };
    
    points.push({
      latitude: currentLocation.lat,
      longitude: currentLocation.lng,
      speed: 0.3 + Math.random() * 2.0, // 속도 변화 큼
      heading: segment.direction + (Math.random() - 0.5) * 30,
      timestamp: new Date(startTime + i * samplingInterval * 1000),
    });
  }
  
  return {
    locations: points,
    label: 'wandering',
  };
}
```

**특징**
- 반복적인 이동 (같은 경로 반복)
- 불규칙한 경로
- 속도 변화가 큰 이동
- 치매 환자 배회 패턴 시뮬레이션

### 5.3 자동 시퀀스 생성

#### 5.3.1 경로 기반 시퀀스 생성

**프로세스**
1. 경로 포인트 추출
2. 샘플링 간격에 따라 중간 포인트 생성
3. 속도, 방향, 정확도 계산
4. 타임스탬프 생성
5. 배터리 레벨 시뮬레이션

**구현**
```typescript
function generateSequenceFromRoute(
  route: Route,
  config: SequenceConfig
): Sequence {
  const { samplingInterval, speed, accuracy, batteryLevel } = config;
  const points: LocationPoint[] = [];
  
  // 경로를 따라 포인트 생성
  for (let i = 0; i < route.path.length - 1; i++) {
    const start = route.path[i];
    const end = route.path[i + 1];
    const distance = calculateDistance(start, end);
    const duration = distance / speed;
    const numPoints = Math.ceil(duration / samplingInterval);
    
    for (let j = 0; j < numPoints; j++) {
      const ratio = j / numPoints;
      const lat = start.lat + (end.lat - start.lat) * ratio;
      const lng = start.lng + (end.lng - start.lng) * ratio;
      
      // GPS 노이즈 추가
      const noise = (Math.random() - 0.5) * (accuracy / 111000);
      
      points.push({
        latitude: lat + noise,
        longitude: lng + noise,
        accuracy: accuracy + (Math.random() - 0.5) * 10,
        speed: speed + (Math.random() - 0.5) * 0.5,
        heading: calculateHeading(start, end),
        batteryLevel: batteryLevel - (i * 0.1), // 점진적 감소
        timestamp: new Date(startTime + (i * numPoints + j) * samplingInterval * 1000),
      });
    }
  }
  
  return {
    locations: points,
    label: route.patternType,
  };
}
```

### 5.4 배치 생성

#### 5.4.1 배치 생성 설정

**설정 항목**
- 패턴 타입 (정상/비정상/배회)
- 생성 개수 (1~1000개)
- 시퀀스 길이 (10~100개 포인트)
- 기준 위치 (위도/경도)
- 파라미터 범위 (속도, 거리 등)

**구현**
```typescript
async function generateBatch(config: BatchConfig): Promise<Sequence[]> {
  const { patternType, count, sequenceLength, baseLocation } = config;
  const sequences: Sequence[] = [];
  
  for (let i = 0; i < count; i++) {
    const sequence = await generateSequence({
      patternType,
      sequenceLength,
      baseLocation: {
        lat: baseLocation.lat + (Math.random() - 0.5) * 0.01,
        lng: baseLocation.lng + (Math.random() - 0.5) * 0.01,
      },
      ...config.params,
    });
    
    sequences.push(sequence);
    
    // 진행률 업데이트
    updateProgress((i + 1) / count * 100);
  }
  
  return sequences;
}
```

### 5.5 데이터 검증

#### 5.5.1 검증 항목

- **완전성**: 필수 필드 누락 여부
- **정확성**: 좌표 범위, 속도 범위 등
- **일관성**: 타임스탬프 순서, 위치 순서
- **다양성**: 패턴 분포, 시간대 분포

**구현**
```typescript
function validateSequence(sequence: Sequence): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // 완전성 검증
  if (sequence.locations.length === 0) {
    errors.push('위치 데이터가 없습니다.');
  }
  
  // 정확성 검증
  for (const loc of sequence.locations) {
    if (loc.latitude < -90 || loc.latitude > 90) {
      errors.push(`잘못된 위도: ${loc.latitude}`);
    }
    if (loc.longitude < -180 || loc.longitude > 180) {
      errors.push(`잘못된 경도: ${loc.longitude}`);
    }
    if (loc.speed && (loc.speed < 0 || loc.speed > 50)) {
      warnings.push(`비정상적인 속도: ${loc.speed} m/s`);
    }
  }
  
  // 일관성 검증
  for (let i = 1; i < sequence.locations.length; i++) {
    const prev = sequence.locations[i - 1];
    const curr = sequence.locations[i];
    if (new Date(curr.timestamp) <= new Date(prev.timestamp)) {
      errors.push(`타임스탬프 순서 오류: ${i}`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}
```

### 5.6 환자 페르소나 기반 데이터 생성

#### 5.6.1 페르소나 정의

**페르소나 속성**
```typescript
interface PatientPersona {
  id: string;
  name: string;
  age: number;                    // 나이 (65~95세)
  dementiaStage: 'mild' | 'moderate' | 'severe';  // 치매 단계
  mobility: 'high' | 'medium' | 'low';            // 이동성
  lifestyle: 'active' | 'moderate' | 'sedentary'; // 생활 패턴
  livingSituation: 'alone' | 'with_family' | 'facility'; // 거주 환경
  healthConditions: string[];      // 건강 상태
  dailyRoutine: DailyRoutine;     // 일상 루틴
  riskFactors: RiskFactor[];       // 위험 요인
}

interface DailyRoutine {
  wakeUpTime: string;             // 기상 시간 (HH:mm)
  sleepTime: string;              // 취침 시간 (HH:mm)
  mealTimes: string[];            // 식사 시간
  activityTimes: ActivityTime[];  // 활동 시간대
}

interface ActivityTime {
  start: string;                   // 시작 시간
  end: string;                     // 종료 시간
  activity: 'walk' | 'shopping' | 'visit' | 'exercise' | 'rest';
  location: 'home' | 'nearby' | 'far';
  frequency: 'daily' | 'weekly' | 'occasional';
}

interface RiskFactor {
  type: 'wandering' | 'disorientation' | 'agitation' | 'sundowning';
  severity: 'low' | 'medium' | 'high';
  timeOfDay?: string[];            // 발생 시간대
}
```

#### 5.6.2 페르소나별 이동 패턴 특성

**경증 치매 (Mild Dementia)**
- 이동성: 높음 (high)
- 평균 속도: 1.0~1.8 m/s
- 이동 반경: 집 주변 300~800m
- 활동 시간: 오전 9시~오후 6시
- 배회 빈도: 낮음 (주 1~2회)
- 특징: 규칙적인 일상 루틴, 친숙한 경로 선호

**중등도 치매 (Moderate Dementia)**
- 이동성: 중간 (medium)
- 평균 속도: 0.6~1.2 m/s
- 이동 반경: 집 주변 200~500m
- 활동 시간: 오전 10시~오후 5시
- 배회 빈도: 중간 (주 3~5회)
- 특징: 방향 감각 저하, 반복적인 이동 증가

**중증 치매 (Severe Dementia)**
- 이동성: 낮음 (low)
- 평균 속도: 0.3~0.8 m/s
- 이동 반경: 집 주변 100~300m
- 활동 시간: 불규칙
- 배회 빈도: 높음 (일 1~3회)
- 특징: 심한 방향 감각 상실, 불규칙한 이동 패턴

#### 5.6.3 페르소나 기반 패턴 생성 알고리즘

**정상 패턴 생성 (페르소나 반영)**
```typescript
function generateNormalPatternWithPersona(
  persona: PatientPersona,
  config: NormalPatternConfig
): Sequence {
  const {
    baseLocation,
    duration,
    samplingInterval,
  } = config;
  
  // 페르소나 기반 파라미터 조정
  const radius = getRadiusByPersona(persona); // 페르소나별 반경
  const speedRange = getSpeedRangeByPersona(persona); // 페르소나별 속도 범위
  const activityTime = getActivityTimeByPersona(persona); // 활동 시간대
  
  const points = [];
  const numPoints = Math.floor(duration / samplingInterval);
  const startTime = getStartTimeByPersona(persona, activityTime);
  
  for (let i = 0; i < numPoints; i++) {
    const currentTime = new Date(startTime.getTime() + i * samplingInterval * 1000);
    const hour = currentTime.getHours();
    
    // 시간대별 활동 패턴 반영
    const activity = getActivityByTime(persona, hour);
    
    // 활동에 따른 위치 생성
    let lat, lng;
    if (activity === 'home') {
      // 집 주변 좁은 반경
      const homeRadius = radius * 0.3;
      const angle = Math.random() * 2 * Math.PI;
      const distance = homeRadius * Math.random();
      lat = baseLocation.lat + (distance / 111000) * Math.cos(angle);
      lng = baseLocation.lng + (distance / 111000) * Math.sin(angle);
    } else if (activity === 'nearby') {
      // 집 주변 중간 반경
      const angle = (i / numPoints) * 2 * Math.PI;
      const distance = radius * (0.3 + Math.random() * 0.4);
      lat = baseLocation.lat + (distance / 111000) * Math.cos(angle);
      lng = baseLocation.lng + (distance / 111000) * Math.sin(angle);
    } else {
      // 집 주변 넓은 반경
      const angle = (i / numPoints) * 2 * Math.PI;
      const distance = radius * (0.6 + Math.random() * 0.4);
      lat = baseLocation.lat + (distance / 111000) * Math.cos(angle);
      lng = baseLocation.lng + (distance / 111000) * Math.sin(angle);
    }
    
    // 페르소나별 속도 적용
    const speed = speedRange.min + Math.random() * (speedRange.max - speedRange.min);
    
    points.push({
      latitude: lat,
      longitude: lng,
      speed: speed,
      timestamp: currentTime,
      activity: activity,
    });
  }
  
  return {
    locations: points,
    label: 'normal',
    personaId: persona.id,
  };
}

// 페르소나별 반경 계산
function getRadiusByPersona(persona: PatientPersona): number {
  const baseRadius = {
    'mild': 500,
    'moderate': 300,
    'severe': 150,
  }[persona.dementiaStage];
  
  const mobilityFactor = {
    'high': 1.2,
    'medium': 1.0,
    'low': 0.7,
  }[persona.mobility];
  
  return baseRadius * mobilityFactor;
}

// 페르소나별 속도 범위
function getSpeedRangeByPersona(persona: PatientPersona): { min: number; max: number } {
  const baseSpeed = {
    'mild': { min: 1.0, max: 1.8 },
    'moderate': { min: 0.6, max: 1.2 },
    'severe': { min: 0.3, max: 0.8 },
  }[persona.dementiaStage];
  
  const mobilityFactor = {
    'high': 1.1,
    'medium': 1.0,
    'low': 0.9,
  }[persona.mobility];
  
  return {
    min: baseSpeed.min * mobilityFactor,
    max: baseSpeed.max * mobilityFactor,
  };
}
```

**비정상 패턴 생성 (페르소나 반영)**
```typescript
function generateAnomalyPatternWithPersona(
  persona: PatientPersona,
  config: AnomalyPatternConfig
): Sequence {
  const {
    baseLocation,
    duration,
    samplingInterval,
  } = config;
  
  // 페르소나의 위험 요인 반영
  const riskFactors = persona.riskFactors.filter(rf => 
    rf.type === 'wandering' || rf.type === 'disorientation'
  );
  
  // 위험 요인에 따른 비정상 패턴 강도 조정
  const anomalyIntensity = calculateAnomalyIntensity(riskFactors);
  
  const points = [];
  const numPoints = Math.floor(duration / samplingInterval);
  let currentLocation = baseLocation;
  
  for (let i = 0; i < numPoints; i++) {
    const currentTime = new Date(startTime + i * samplingInterval * 1000);
    const hour = currentTime.getHours();
    
    // 시간대별 위험도 확인 (일몰 증후군 등)
    const timeRisk = getTimeRisk(persona, hour);
    const isAnomalyTime = timeRisk > 0.5;
    
    if (isAnomalyTime) {
      // 비정상 패턴 강화
      const headingChange = 90 + Math.random() * 90 * anomalyIntensity;
      const distance = (10 + Math.random() * 50) * anomalyIntensity;
      
      const direction = Math.random() * 2 * Math.PI;
      const lat = currentLocation.lat + (distance / 111000) * Math.cos(direction);
      const lng = currentLocation.lng + (distance / 111000) * Math.sin(direction);
      
      // 집에서의 거리 확인
      const distanceFromHome = calculateDistance(baseLocation, { lat, lng });
      const minDistance = getMinDistanceByPersona(persona);
      
      if (distanceFromHome < minDistance) {
        // 집에서 멀리 이동
        const awayDirection = Math.atan2(
          lat - baseLocation.lat,
          lng - baseLocation.lng
        );
        const awayDistance = minDistance - distanceFromHome + 100;
        currentLocation = {
          lat: baseLocation.lat + (awayDistance / 111000) * Math.cos(awayDirection),
          lng: baseLocation.lng + (awayDistance / 111000) * Math.sin(awayDirection),
        };
      } else {
        currentLocation = { lat, lng };
      }
      
      // 페르소나별 속도 (비정상 패턴)
      const speedRange = getAnomalySpeedRange(persona);
      const speed = speedRange.min + Math.random() * (speedRange.max - speedRange.min);
      
      points.push({
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        speed: speed,
        heading: (headingChange + (i * 30)) % 360,
        timestamp: currentTime,
        anomalyType: 'wandering',
      });
    } else {
      // 정상 패턴 유지
      const angle = (i / numPoints) * 2 * Math.PI;
      const radius = getRadiusByPersona(persona);
      const distance = radius * (0.5 + Math.random() * 0.5);
      currentLocation = {
        lat: baseLocation.lat + (distance / 111000) * Math.cos(angle),
        lng: baseLocation.lng + (distance / 111000) * Math.sin(angle),
      };
      
      const speedRange = getSpeedRangeByPersona(persona);
      const speed = speedRange.min + Math.random() * (speedRange.max - speedRange.min);
      
      points.push({
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        speed: speed,
        timestamp: currentTime,
        anomalyType: 'normal',
      });
    }
  }
  
  return {
    locations: points,
    label: 'anomaly',
    personaId: persona.id,
  };
}
```

**배회 패턴 생성 (페르소나 반영)**
```typescript
function generateWanderingPatternWithPersona(
  persona: PatientPersona,
  config: WanderingPatternConfig
): Sequence {
  const {
    baseLocation,
    duration,
    samplingInterval,
  } = config;
  
  // 페르소나의 배회 특성 반영
  const wanderingFrequency = getWanderingFrequency(persona);
  const wanderingIntensity = getWanderingIntensity(persona);
  
  const points = [];
  const numPoints = Math.floor(duration / samplingInterval);
  let currentLocation = baseLocation;
  
  // 배회 경로 세그먼트 생성 (페르소나별)
  const pathSegments = generateWanderingPath(persona, baseLocation);
  
  for (let i = 0; i < numPoints; i++) {
    const currentTime = new Date(startTime + i * samplingInterval * 1000);
    
    // 배회 빈도에 따른 패턴 적용
    const isWandering = Math.random() < wanderingFrequency;
    
    if (isWandering) {
      // 배회 패턴
      const segmentIndex = i % pathSegments.length;
      const segment = pathSegments[segmentIndex];
      
      const lat = baseLocation.lat + 
        (segment.distance / 111000) * Math.cos(segment.direction * Math.PI / 180);
      const lng = baseLocation.lng + 
        (segment.distance / 111000) * Math.sin(segment.direction * Math.PI / 180);
      
      // 배회 강도에 따른 노이즈
      const noise = (Math.random() - 0.5) * 0.0001 * wanderingIntensity;
      currentLocation = {
        lat: lat + noise,
        lng: lng + noise,
      };
      
      // 배회 시 속도 변화 (불규칙)
      const speed = 0.2 + Math.random() * 1.5 * wanderingIntensity;
      
      points.push({
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        speed: speed,
        heading: segment.direction + (Math.random() - 0.5) * 30 * wanderingIntensity,
        timestamp: currentTime,
        wanderingIntensity: wanderingIntensity,
      });
    } else {
      // 정상 패턴
      const radius = getRadiusByPersona(persona);
      const angle = (i / numPoints) * 2 * Math.PI;
      const distance = radius * (0.3 + Math.random() * 0.4);
      currentLocation = {
        lat: baseLocation.lat + (distance / 111000) * Math.cos(angle),
        lng: baseLocation.lng + (distance / 111000) * Math.sin(angle),
      };
      
      const speedRange = getSpeedRangeByPersona(persona);
      const speed = speedRange.min + Math.random() * (speedRange.max - speedRange.min);
      
      points.push({
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        speed: speed,
        timestamp: currentTime,
        wanderingIntensity: 0,
      });
    }
  }
  
  return {
    locations: points,
    label: 'wandering',
    personaId: persona.id,
  };
}
```

#### 5.6.4 페르소나 템플릿 관리

**기본 페르소나 템플릿**
```typescript
const defaultPersonas: PatientPersona[] = [
  {
    id: 'persona-mild-active',
    name: '경증 치매 - 활동적',
    age: 72,
    dementiaStage: 'mild',
    mobility: 'high',
    lifestyle: 'active',
    livingSituation: 'with_family',
    healthConditions: ['hypertension'],
    dailyRoutine: {
      wakeUpTime: '07:00',
      sleepTime: '22:00',
      mealTimes: ['08:00', '12:30', '18:00'],
      activityTimes: [
        { start: '09:00', end: '10:00', activity: 'walk', location: 'nearby', frequency: 'daily' },
        { start: '14:00', end: '15:00', activity: 'shopping', location: 'nearby', frequency: 'weekly' },
      ],
    },
    riskFactors: [
      { type: 'wandering', severity: 'low', timeOfDay: ['14:00', '16:00'] },
    ],
  },
  {
    id: 'persona-moderate-sedentary',
    name: '중등도 치매 - 주로 집에 있음',
    age: 78,
    dementiaStage: 'moderate',
    mobility: 'medium',
    lifestyle: 'sedentary',
    livingSituation: 'alone',
    healthConditions: ['diabetes', 'arthritis'],
    dailyRoutine: {
      wakeUpTime: '08:00',
      sleepTime: '21:00',
      mealTimes: ['09:00', '13:00', '18:00'],
      activityTimes: [
        { start: '10:00', end: '11:00', activity: 'walk', location: 'home', frequency: 'daily' },
      ],
    },
    riskFactors: [
      { type: 'disorientation', severity: 'medium', timeOfDay: ['18:00', '20:00'] },
      { type: 'sundowning', severity: 'high', timeOfDay: ['17:00', '19:00'] },
    ],
  },
  {
    id: 'persona-severe-wandering',
    name: '중증 치매 - 배회 경향',
    age: 85,
    dementiaStage: 'severe',
    mobility: 'low',
    lifestyle: 'moderate',
    livingSituation: 'facility',
    healthConditions: ['dementia', 'parkinson'],
    dailyRoutine: {
      wakeUpTime: '06:00',
      sleepTime: '20:00',
      mealTimes: ['07:30', '12:00', '17:30'],
      activityTimes: [],
    },
    riskFactors: [
      { type: 'wandering', severity: 'high', timeOfDay: ['10:00', '12:00', '14:00', '16:00'] },
      { type: 'disorientation', severity: 'high' },
      { type: 'agitation', severity: 'medium', timeOfDay: ['15:00', '17:00'] },
    ],
  },
];
```

#### 5.6.5 페르소나 기반 배치 생성

**페르소나별 배치 생성 설정**
```typescript
interface PersonaBatchConfig {
  persona: PatientPersona;
  patternType: 'normal' | 'anomaly' | 'wandering' | 'mixed';
  count: number;
  sequenceLength: number;
  baseLocation: { lat: number; lng: number };
  timeRange?: {
    start: string;  // HH:mm
    end: string;    // HH:mm
  };
  dateRange?: {
    start: Date;
    end: Date;
  };
}

async function generateBatchWithPersona(
  config: PersonaBatchConfig
): Promise<Sequence[]> {
  const { persona, patternType, count, sequenceLength, baseLocation } = config;
  const sequences: Sequence[] = [];
  
  for (let i = 0; i < count; i++) {
    // 패턴 타입 결정 (mixed인 경우 페르소나 기반 확률 분포)
    const actualPatternType = patternType === 'mixed'
      ? determinePatternTypeByPersona(persona)
      : patternType;
    
    // 페르소나 기반 시퀀스 생성
    const sequence = await generateSequenceWithPersona({
      persona,
      patternType: actualPatternType,
      sequenceLength,
      baseLocation: {
        lat: baseLocation.lat + (Math.random() - 0.5) * 0.01,
        lng: baseLocation.lng + (Math.random() - 0.5) * 0.01,
      },
      timeRange: config.timeRange,
      dateRange: config.dateRange,
    });
    
    sequences.push(sequence);
    
    // 진행률 업데이트
    updateProgress((i + 1) / count * 100);
  }
  
  return sequences;
}

// 페르소나 기반 패턴 타입 결정
function determinePatternTypeByPersona(persona: PatientPersona): 'normal' | 'anomaly' | 'wandering' {
  const riskLevel = calculateOverallRiskLevel(persona);
  
  // 위험도에 따른 패턴 분포
  const random = Math.random();
  if (riskLevel === 'high') {
    // 높은 위험도: 배회 40%, 비정상 30%, 정상 30%
    if (random < 0.4) return 'wandering';
    if (random < 0.7) return 'anomaly';
    return 'normal';
  } else if (riskLevel === 'medium') {
    // 중간 위험도: 배회 20%, 비정상 20%, 정상 60%
    if (random < 0.2) return 'wandering';
    if (random < 0.4) return 'anomaly';
    return 'normal';
  } else {
    // 낮은 위험도: 배회 10%, 비정상 10%, 정상 80%
    if (random < 0.1) return 'wandering';
    if (random < 0.2) return 'anomaly';
    return 'normal';
  }
}
```

#### 5.6.6 페르소나 통계 및 분석

**페르소나별 데이터 통계**
```typescript
interface PersonaStatistics {
  personaId: string;
  totalSequences: number;
  patternDistribution: {
    normal: number;
    anomaly: number;
    wandering: number;
  };
  averageSpeed: number;
  averageDistance: number;
  timeDistribution: {
    morning: number;    // 06:00~12:00
    afternoon: number; // 12:00~18:00
    evening: number;   // 18:00~22:00
    night: number;     // 22:00~06:00
  };
  riskScore: number;
}

function calculatePersonaStatistics(
  sequences: Sequence[],
  persona: PatientPersona
): PersonaStatistics {
  const personaSequences = sequences.filter(s => s.personaId === persona.id);
  
  const patternDistribution = {
    normal: personaSequences.filter(s => s.label === 'normal').length,
    anomaly: personaSequences.filter(s => s.label === 'anomaly').length,
    wandering: personaSequences.filter(s => s.label === 'wandering').length,
  };
  
  const speeds = personaSequences.flatMap(s => 
    s.locations.map(loc => loc.speed)
  );
  const averageSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length;
  
  const distances = personaSequences.map(s => 
    calculateTotalDistance(s.locations)
  );
  const averageDistance = distances.reduce((a, b) => a + b, 0) / distances.length;
  
  const timeDistribution = calculateTimeDistribution(personaSequences);
  const riskScore = calculateRiskScore(persona, patternDistribution);
  
  return {
    personaId: persona.id,
    totalSequences: personaSequences.length,
    patternDistribution,
    averageSpeed,
    averageDistance,
    timeDistribution,
    riskScore,
  };
}
```

### 5.7 연속 데이터셋 생성

#### 5.7.1 연속 데이터셋 개요

**목적**
- 여러 날짜에 걸쳐 연속적인 위치 데이터 생성
- 일관된 패턴 유지 (같은 페르소나, 같은 생활 패턴)
- 시간대별 변화 반영 (요일별, 계절별)
- 점진적 변화 시뮬레이션 (치매 진행, 건강 상태 변화)
- 이벤트 기반 변화 (병원 방문, 가족 방문 등)

**특징**
- 며칠~몇 주에 걸친 연속 데이터
- 일일 루틴의 일관성 유지
- 자연스러운 변화 (약간의 변동성 포함)
- 실제 환자 데이터와 유사한 패턴

#### 5.7.2 연속 데이터셋 생성 설정

**설정 인터페이스**
```typescript
interface ContinuousDatasetConfig {
  patientId: string;
  persona: PatientPersona;
  dateRange: {
    start: Date;
    end: Date;
  };
  samplingInterval: number;        // 초 단위 (기본: 5초)
  dailySequenceCount: number;      // 하루당 시퀀스 개수 (기본: 10~20개)
  patternVariation: 'low' | 'medium' | 'high';  // 패턴 변동성
  includeEvents: boolean;          // 이벤트 포함 여부
  events?: DatasetEvent[];         // 특정 이벤트 목록
  progressionModel?: ProgressionModel;  // 진행 모델 (치매 진행 등)
}

interface DatasetEvent {
  date: Date;
  type: 'hospital_visit' | 'family_visit' | 'special_activity' | 'health_incident';
  duration: number;                // 시간 단위
  impact: 'low' | 'medium' | 'high';  // 패턴에 미치는 영향
  location?: { lat: number; lng: number };  // 이벤트 위치
  description?: string;
}

interface ProgressionModel {
  type: 'stable' | 'gradual_decline' | 'rapid_decline' | 'fluctuating';
  parameters?: {
    mobilityDecline?: number;      // 이동성 감소율 (주당 %)
    wanderingIncrease?: number;     // 배회 증가율 (주당 %)
    confusionIncrease?: number;     // 혼란 증가율 (주당 %)
  };
}
```

#### 5.7.3 일일 루틴 기반 생성

**일일 루틴 반영 알고리즘**
```typescript
function generateDailyRoutine(
  persona: PatientPersona,
  date: Date,
  baseLocation: { lat: number; lng: number },
  config: ContinuousDatasetConfig
): Sequence[] {
  const sequences: Sequence[] = [];
  const dayOfWeek = date.getDay();
  const dailyRoutine = persona.dailyRoutine;
  
  // 하루의 활동 시간대별로 시퀀스 생성
  const activityTimes = getActivityTimesForDay(persona, dayOfWeek);
  
  for (const activityTime of activityTimes) {
    const startTime = new Date(date);
    const [startHour, startMinute] = activityTime.start.split(':').map(Number);
    startTime.setHours(startHour, startMinute, 0, 0);
    
    const endTime = new Date(date);
    const [endHour, endMinute] = activityTime.end.split(':').map(Number);
    endTime.setHours(endHour, endMinute, 0, 0);
    
    const duration = (endTime.getTime() - startTime.getTime()) / 1000; // 초 단위
    
    // 활동 타입에 따른 패턴 생성
    const sequence = generateActivitySequence({
      persona,
      activity: activityTime.activity,
      location: activityTime.location,
      startTime,
      duration,
      baseLocation,
      samplingInterval: config.samplingInterval,
      variation: config.patternVariation,
    });
    
    sequences.push(sequence);
  }
  
  // 식사 시간, 휴식 시간 등 추가 시퀀스 생성
  const mealSequences = generateMealTimeSequences(persona, date, baseLocation, config);
  sequences.push(...mealSequences);
  
  return sequences;
}

// 활동 타입별 시퀀스 생성
function generateActivitySequence(config: {
  persona: PatientPersona;
  activity: string;
  location: string;
  startTime: Date;
  duration: number;
  baseLocation: { lat: number; lng: number };
  samplingInterval: number;
  variation: string;
}): Sequence {
  const { persona, activity, location, startTime, duration, baseLocation, samplingInterval, variation } = config;
  
  const numPoints = Math.floor(duration / samplingInterval);
  const points: LocationPoint[] = [];
  
  // 활동 타입에 따른 경로 생성
  let path: PathPoint[];
  if (activity === 'walk' && location === 'nearby') {
    // 산책: 집 주변 원형 경로
    path = generateCircularPath(baseLocation, getRadiusByPersona(persona), numPoints);
  } else if (activity === 'shopping' && location === 'nearby') {
    // 쇼핑: 집에서 상점까지 직선 경로 + 체류
    path = generateShoppingPath(baseLocation, numPoints);
  } else if (activity === 'home') {
    // 집에 있음: 좁은 반경 내 랜덤 이동
    path = generateHomePath(baseLocation, numPoints);
  } else {
    // 기본: 집 주변 순환
    path = generateCircularPath(baseLocation, getRadiusByPersona(persona) * 0.5, numPoints);
  }
  
  // 변동성 추가
  const variedPath = applyVariation(path, variation);
  
  // 위치 포인트 생성
  for (let i = 0; i < variedPath.length; i++) {
    const point = variedPath[i];
    const timestamp = new Date(startTime.getTime() + i * samplingInterval * 1000);
    
    // 속도 계산 (이전 포인트와의 거리 기반)
    const speed = i > 0
      ? calculateSpeed(variedPath[i - 1], point, samplingInterval)
      : getSpeedByPersona(persona);
    
    points.push({
      latitude: point.lat,
      longitude: point.lng,
      speed: speed,
      heading: i > 0 ? calculateHeading(variedPath[i - 1], point) : 0,
      accuracy: 10 + Math.random() * 10,
      batteryLevel: 100 - (i * 0.01), // 점진적 감소
      timestamp: timestamp,
      activity: activity,
    });
  }
  
  return {
    id: generateSequenceId(),
    patternType: determinePatternType(activity, location),
    locations: points,
    label: 'normal',
    personaId: persona.id,
    metadata: {
      createdAt: new Date(),
      baseLocation: baseLocation,
      duration: duration,
      samplingInterval: samplingInterval,
      persona: persona,
      date: startTime,
      activity: activity,
    },
  };
}
```

#### 5.7.4 요일별 패턴 변화

**요일별 패턴 반영**
```typescript
function getActivityTimesForDay(
  persona: PatientPersona,
  dayOfWeek: number
): ActivityTime[] {
  const baseActivities = persona.dailyRoutine.activityTimes;
  const dayName = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][dayOfWeek];
  
  // 요일별 특별 활동 추가
  const daySpecificActivities: ActivityTime[] = [];
  
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    // 주말: 가족 방문, 외출 등
    daySpecificActivities.push({
      start: '14:00',
      end: '16:00',
      activity: 'visit',
      location: 'nearby',
      frequency: 'weekly',
    });
  }
  
  if (dayOfWeek === 2 || dayOfWeek === 5) {
    // 화요일, 금요일: 쇼핑
    daySpecificActivities.push({
      start: '10:00',
      end: '11:30',
      activity: 'shopping',
      location: 'nearby',
      frequency: 'weekly',
    });
  }
  
  // frequency에 따라 필터링
  const filteredActivities = baseActivities.filter(activity => {
    if (activity.frequency === 'daily') return true;
    if (activity.frequency === 'weekly') {
      // 주 1회 활동은 특정 요일에만
      return Math.random() < 0.2; // 20% 확률
    }
    return false;
  });
  
  return [...filteredActivities, ...daySpecificActivities];
}
```

#### 5.7.5 이벤트 기반 변화

**이벤트 반영 알고리즘**
```typescript
function applyEventToDay(
  sequences: Sequence[],
  event: DatasetEvent,
  persona: PatientPersona,
  baseLocation: { lat: number; lng: number }
): Sequence[] {
  const eventSequences: Sequence[] = [];
  
  // 이벤트 시작 시간
  const eventStart = new Date(event.date);
  eventStart.setHours(10, 0, 0, 0); // 기본 오전 10시
  
  // 이벤트 타입에 따른 패턴 생성
  if (event.type === 'hospital_visit') {
    // 병원 방문: 집에서 병원까지 이동
    const hospitalLocation = event.location || {
      lat: baseLocation.lat + 0.01, // 약 1km 떨어진 위치
      lng: baseLocation.lng + 0.01,
    };
    
    // 병원 가는 경로
    const toHospital = generatePathSequence({
      start: baseLocation,
      end: hospitalLocation,
      startTime: eventStart,
      persona,
      activity: 'hospital_visit',
    });
    eventSequences.push(toHospital);
    
    // 병원에서 체류 (1~2시간)
    const atHospital = generateStationarySequence({
      location: hospitalLocation,
      startTime: new Date(eventStart.getTime() + 30 * 60 * 1000), // 30분 후
      duration: event.duration * 60 * 60 * 1000,
      persona,
    });
    eventSequences.push(atHospital);
    
    // 집으로 돌아오는 경로
    const fromHospital = generatePathSequence({
      start: hospitalLocation,
      end: baseLocation,
      startTime: new Date(eventStart.getTime() + (event.duration + 0.5) * 60 * 60 * 1000),
      persona,
      activity: 'return_home',
    });
    eventSequences.push(fromHospital);
    
  } else if (event.type === 'family_visit') {
    // 가족 방문: 집에 있지만 활동 증가
    const visitSequences = generateFamilyVisitSequences({
      baseLocation,
      startTime: eventStart,
      duration: event.duration,
      persona,
    });
    eventSequences.push(...visitSequences);
    
  } else if (event.type === 'health_incident') {
    // 건강 사고: 비정상 패턴 생성
    const incidentSequences = generateHealthIncidentSequences({
      baseLocation,
      startTime: eventStart,
      duration: event.duration,
      persona,
      impact: event.impact,
    });
    eventSequences.push(...incidentSequences);
  }
  
  // 기존 시퀀스와 병합 (시간순 정렬)
  const allSequences = [...sequences, ...eventSequences].sort((a, b) => {
    const timeA = a.locations[0]?.timestamp || new Date(0);
    const timeB = b.locations[0]?.timestamp || new Date(0);
    return timeA.getTime() - timeB.getTime();
  });
  
  return allSequences;
}
```

#### 5.7.6 진행 모델 (Progression Model)

**점진적 변화 시뮬레이션**
```typescript
function applyProgressionModel(
  persona: PatientPersona,
  date: Date,
  startDate: Date,
  progressionModel: ProgressionModel
): PatientPersona {
  if (progressionModel.type === 'stable') {
    return persona; // 변화 없음
  }
  
  const weeksElapsed = Math.floor((date.getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
  
  const modifiedPersona = { ...persona };
  
  if (progressionModel.type === 'gradual_decline') {
    // 점진적 악화
    const mobilityDecline = (progressionModel.parameters?.mobilityDecline || 2) * weeksElapsed;
    const wanderingIncrease = (progressionModel.parameters?.wanderingIncrease || 5) * weeksElapsed;
    
    // 이동성 감소
    if (modifiedPersona.mobility === 'high' && mobilityDecline > 20) {
      modifiedPersona.mobility = 'medium';
    } else if (modifiedPersona.mobility === 'medium' && mobilityDecline > 40) {
      modifiedPersona.mobility = 'low';
    }
    
    // 배회 위험 증가
    const existingWandering = modifiedPersona.riskFactors.find(rf => rf.type === 'wandering');
    if (existingWandering) {
      if (wanderingIncrease > 30 && existingWandering.severity === 'low') {
        existingWandering.severity = 'medium';
      } else if (wanderingIncrease > 60 && existingWandering.severity === 'medium') {
        existingWandering.severity = 'high';
      }
    } else if (wanderingIncrease > 20) {
      modifiedPersona.riskFactors.push({
        type: 'wandering',
        severity: 'low',
        timeOfDay: ['14:00', '16:00'],
      });
    }
    
  } else if (progressionModel.type === 'rapid_decline') {
    // 급격한 악화
    const declineRate = 3; // 3배 빠른 악화
    const mobilityDecline = (progressionModel.parameters?.mobilityDecline || 2) * weeksElapsed * declineRate;
    
    if (mobilityDecline > 15) {
      modifiedPersona.mobility = 'low';
    }
    if (mobilityDecline > 30) {
      modifiedPersona.dementiaStage = 'severe';
    }
  }
  
  return modifiedPersona;
}
```

#### 5.7.7 연속 데이터셋 생성 메인 함수

**전체 생성 프로세스**
```typescript
async function generateContinuousDataset(
  config: ContinuousDatasetConfig
): Promise<Sequence[]> {
  const { patientId, persona, dateRange, progressionModel } = config;
  const allSequences: Sequence[] = [];
  
  const currentDate = new Date(dateRange.start);
  const endDate = new Date(dateRange.end);
  
  // 진행 모델 초기화
  let currentPersona = persona;
  
  while (currentDate <= endDate) {
    // 진행 모델 적용 (페르소나 변화)
    if (progressionModel) {
      currentPersona = applyProgressionModel(
        persona,
        currentDate,
        dateRange.start,
        progressionModel
      );
    }
    
    // 해당 날짜의 일일 루틴 생성
    const dailySequences = generateDailyRoutine(
      currentPersona,
      currentDate,
      config.baseLocation || { lat: 37.5665, lng: 126.9780 },
      config
    );
    
    // 이벤트 적용
    if (config.includeEvents && config.events) {
      const dayEvents = config.events.filter(event => {
        const eventDate = new Date(event.date);
        return eventDate.toDateString() === currentDate.toDateString();
      });
      
      for (const event of dayEvents) {
        const eventSequences = applyEventToDay(
          dailySequences,
          event,
          currentPersona,
          config.baseLocation || { lat: 37.5665, lng: 126.9780 }
        );
        dailySequences.push(...eventSequences);
      }
    }
    
    // 환자 ID 및 날짜 정보 추가
    const sequencesWithMetadata = dailySequences.map(seq => ({
      ...seq,
      patientId: patientId,
      date: currentDate,
    }));
    
    allSequences.push(...sequencesWithMetadata);
    
    // 다음 날로 이동
    currentDate.setDate(currentDate.getDate() + 1);
    
    // 진행률 업데이트
    const progress = ((currentDate.getTime() - dateRange.start.getTime()) /
      (endDate.getTime() - dateRange.start.getTime())) * 100;
    updateProgress(progress);
  }
  
  // 시간순 정렬
  allSequences.sort((a, b) => {
    const timeA = a.locations[0]?.timestamp || new Date(0);
    const timeB = b.locations[0]?.timestamp || new Date(0);
    return timeA.getTime() - timeB.getTime();
  });
  
  return allSequences;
}
```

#### 5.7.8 연속 데이터셋 검증

**연속성 검증**
```typescript
function validateContinuousDataset(
  sequences: Sequence[]
): ContinuousValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // 시간 순서 검증
  for (let i = 1; i < sequences.length; i++) {
    const prev = sequences[i - 1];
    const curr = sequences[i];
    
    const prevLastTime = prev.locations[prev.locations.length - 1]?.timestamp;
    const currFirstTime = curr.locations[0]?.timestamp;
    
    if (prevLastTime && currFirstTime) {
      const timeGap = currFirstTime.getTime() - prevLastTime.getTime();
      const maxGap = 24 * 60 * 60 * 1000; // 24시간
      
      if (timeGap > maxGap) {
        warnings.push(`큰 시간 간격 발견: ${timeGap / (60 * 60 * 1000)}시간`);
      }
      
      if (currFirstTime < prevLastTime) {
        errors.push(`시간 순서 오류: 시퀀스 ${i}`);
      }
    }
  }
  
  // 일관성 검증 (같은 환자, 같은 페르소나)
  const patientIds = new Set(sequences.map(s => s.patientId));
  const personaIds = new Set(sequences.map(s => s.personaId).filter(Boolean));
  
  if (patientIds.size > 1) {
    errors.push('여러 환자 ID가 섞여 있습니다.');
  }
  
  if (personaIds.size > 1) {
    warnings.push('여러 페르소나가 섞여 있습니다. (진행 모델 사용 시 정상)');
  }
  
  // 날짜 범위 검증
  const dates = sequences.map(s => s.metadata.date).filter(Boolean);
  if (dates.length > 0) {
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    const dateRange = (maxDate.getTime() - minDate.getTime()) / (24 * 60 * 60 * 1000);
    
    if (dateRange > 90) {
      warnings.push(`긴 기간의 데이터: ${dateRange}일`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    statistics: {
      totalSequences: sequences.length,
      dateRange: dates.length > 0 ? {
        start: new Date(Math.min(...dates.map(d => d.getTime()))),
        end: new Date(Math.max(...dates.map(d => d.getTime()))),
      } : undefined,
      patientIds: Array.from(patientIds),
      personaIds: Array.from(personaIds),
    },
  };
}
```

### 5.8 데이터 내보내기

#### 5.8.1 내보내기 형식

**AI Service 호환 형식 (페르소나 정보 포함)**
```json
{
  "patient_id": "patient-train-001",
  "persona_id": "persona-mild-active",
  "locations": [
    {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-01-15T10:00:00Z",
      "accuracy": 10.0,
      "speed": 1.2,
      "heading": 45.0,
      "batteryLevel": 85
    }
  ],
  "label": "normal",
  "persona_metadata": {
    "age": 72,
    "dementia_stage": "mild",
    "mobility": "high"
  }
}
```

**연속 데이터셋 내보내기 형식**
```json
{
  "patient_id": "patient-continuous-001",
  "persona_id": "persona-mild-active",
  "date_range": {
    "start": "2025-01-01",
    "end": "2025-01-31"
  },
  "sequences": [
    {
      "date": "2025-01-01",
      "locations": [...],
      "label": "normal"
    },
    {
      "date": "2025-01-02",
      "locations": [...],
      "label": "normal"
    }
  ],
  "events": [
    {
      "date": "2025-01-15",
      "type": "hospital_visit",
      "impact": "medium"
    }
  ],
  "progression": {
    "type": "gradual_decline",
    "mobility_decline": 5.2
  }
}
```

**배치 내보내기**
- 여러 시퀀스를 하나의 JSON 파일로
- 또는 각 시퀀스를 별도 파일로
- 페르소나별 그룹화 옵션
- 날짜별 그룹화 옵션
- 연속 데이터셋 전체를 하나의 파일로

---

## 6. 데이터 형식 설계

### 6.1 내부 데이터 형식

```typescript
interface Sequence {
  id: string;
  patternType: 'normal' | 'anomaly' | 'wandering';
  locations: LocationPoint[];
  label: string;
  personaId?: string;              // 페르소나 ID (선택사항)
  metadata: {
    createdAt: Date;
    baseLocation: { lat: number; lng: number };
    duration: number;
    samplingInterval: number;
    persona?: PatientPersona;       // 페르소나 정보 (선택사항)
  };
}

interface LocationPoint {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy: number;
  speed: number;
  heading: number;
  batteryLevel: number;
  timestamp: Date;
}
```

### 6.2 내보내기 데이터 형식

**AI Service 호환 형식**
```json
{
  "patient_id": "patient-train-001",
  "locations": [
    {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-01-15T10:00:00Z",
      "accuracy": 10.0,
      "speed": 1.2,
      "heading": 45.0,
      "batteryLevel": 85
    }
  ],
  "label": "normal"
}
```

---

## 7. 구현 계획

### 7.1 개발 단계

#### Phase 1: 기본 기능 (1주)
- [ ] 지도 편집기 구현
- [ ] 마커 배치 및 경로 생성
- [ ] 기본 시퀀스 생성

#### Phase 2: 패턴 생성 및 페르소나 (1주)
- [ ] 정상 패턴 생성기
- [ ] 비정상 패턴 생성기
- [ ] 배회 패턴 생성기
- [ ] 페르소나 정의 및 관리
- [ ] 페르소나 기반 패턴 생성

#### Phase 3: 배치 생성 (1주)
- [ ] 배치 생성 UI
- [ ] 템플릿 관리
- [ ] 진행률 표시

#### Phase 4: 연속 데이터셋 생성 (1주)
- [ ] 연속 데이터셋 생성 UI
- [ ] 일일 루틴 기반 생성 로직
- [ ] 요일별 패턴 변화
- [ ] 이벤트 편집기
- [ ] 진행 모델 편집기
- [ ] 연속 데이터셋 검증

#### Phase 5: 데이터 검증 및 내보내기 (1주)
- [ ] 데이터 검증 로직
- [ ] 연속 데이터셋 검증
- [ ] 내보내기 기능
- [ ] 통계 대시보드

### 7.2 파일 구조

```
carelink/src/app/data-generator/
├── page.tsx                          # 메인 페이지
├── components/
│   ├── map-editor.tsx                # 지도 편집기
│   ├── pattern-selector.tsx          # 패턴 선택기
│   ├── persona-selector.tsx          # 페르소나 선택기
│   ├── persona-editor.tsx            # 페르소나 편집기
│   ├── sequence-generator.tsx        # 시퀀스 생성기
│   ├── batch-generator.tsx           # 배치 생성기
│   ├── continuous-generator.tsx      # 연속 데이터셋 생성기
│   ├── event-editor.tsx              # 이벤트 편집기
│   ├── progression-editor.tsx       # 진행 모델 편집기
│   ├── data-validator.tsx             # 데이터 검증기
│   ├── persona-statistics.tsx        # 페르소나 통계
│   └── export-panel.tsx              # 내보내기 패널
└── lib/
    └── data-generator/
        ├── pattern-generators.ts      # 패턴 생성 로직
        ├── persona-generators.ts      # 페르소나 기반 생성 로직
        ├── continuous-generators.ts   # 연속 데이터셋 생성 로직
        ├── event-generators.ts         # 이벤트 기반 생성 로직
        ├── progression-models.ts      # 진행 모델 로직
        ├── sequence-builder.ts        # 시퀀스 빌더
        ├── labeler.ts                 # 라벨링 로직
        ├── validator.ts               # 검증 로직
        └── persona-templates.ts       # 페르소나 템플릿

carelink/src/app/api/data-generator/
├── generate/route.ts                 # 시퀀스 생성 API
├── generate-persona/route.ts         # 페르소나 기반 생성 API
├── generate-continuous/route.ts      # 연속 데이터셋 생성 API
├── validate/route.ts                 # 데이터 검증 API
├── validate-continuous/route.ts      # 연속 데이터셋 검증 API
├── personas/route.ts                 # 페르소나 관리 API
├── events/route.ts                   # 이벤트 관리 API
└── export/route.ts                   # 데이터 내보내기 API
```

---

## 8. 기술 스택

### 8.1 프론트엔드

- **프레임워크**: Next.js 14 (React)
- **지도 라이브러리**: Leaflet
- **UI 컴포넌트**: shadcn/ui
- **상태 관리**: React Hooks (useState, useReducer)
- **타입**: TypeScript

### 8.2 백엔드

- **API**: Next.js API Routes
- **데이터 처리**: Node.js
- **파일 처리**: Node.js fs 모듈

### 8.3 데이터 형식

- **입력**: 지도 마커, 경로 설정
- **출력**: JSON (AI Service 호환 형식)

---

## 부록

### A. 참고 문서

- [모델 학습 계획서](./TRAINING_PLAN.md)
- [모델 학습 가이드](./TRAINING_GUIDE.md)

### B. 예시 시퀀스

**정상 패턴 예시**
```json
{
  "patient_id": "patient-train-001",
  "locations": [
    {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-01-15T10:00:00Z",
      "accuracy": 10.0,
      "speed": 1.2,
      "heading": 45.0,
      "batteryLevel": 85
    }
  ],
  "label": "normal"
}
```

**비정상 패턴 예시**
```json
{
  "patient_id": "patient-train-002",
  "locations": [
    {
      "latitude": 37.6000,
      "longitude": 127.0000,
      "timestamp": "2025-01-15T10:00:00Z",
      "accuracy": 15.0,
      "speed": 5.5,
      "heading": 180.0,
      "batteryLevel": 75
    }
  ],
  "label": "anomaly"
}
```

### C. 페르소나 예시

**경증 치매 - 활동적 페르소나**
```json
{
  "id": "persona-mild-active",
  "name": "경증 치매 - 활동적",
  "age": 72,
  "dementia_stage": "mild",
  "mobility": "high",
  "lifestyle": "active",
  "living_situation": "with_family",
  "daily_routine": {
    "wake_up_time": "07:00",
    "sleep_time": "22:00",
    "meal_times": ["08:00", "12:30", "18:00"],
    "activity_times": [
      {
        "start": "09:00",
        "end": "10:00",
        "activity": "walk",
        "location": "nearby",
        "frequency": "daily"
      }
    ]
  },
  "risk_factors": [
    {
      "type": "wandering",
      "severity": "low",
      "time_of_day": ["14:00", "16:00"]
    }
  ]
}
```

**중등도 치매 - 주로 집에 있음 페르소나**
```json
{
  "id": "persona-moderate-sedentary",
  "name": "중등도 치매 - 주로 집에 있음",
  "age": 78,
  "dementia_stage": "moderate",
  "mobility": "medium",
  "lifestyle": "sedentary",
  "living_situation": "alone",
  "daily_routine": {
    "wake_up_time": "08:00",
    "sleep_time": "21:00",
    "meal_times": ["09:00", "13:00", "18:00"],
    "activity_times": [
      {
        "start": "10:00",
        "end": "11:00",
        "activity": "walk",
        "location": "home",
        "frequency": "daily"
      }
    ]
  },
  "risk_factors": [
    {
      "type": "disorientation",
      "severity": "medium",
      "time_of_day": ["18:00", "20:00"]
    },
    {
      "type": "sundowning",
      "severity": "high",
      "time_of_day": ["17:00", "19:00"]
    }
  ]
}
```

**페르소나 기반 생성 데이터 예시**
```json
{
  "patient_id": "patient-train-003",
  "persona_id": "persona-mild-active",
  "locations": [
    {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-01-15T09:00:00Z",
      "accuracy": 10.0,
      "speed": 1.5,
      "heading": 45.0,
      "batteryLevel": 90,
      "activity": "walk"
    }
  ],
  "label": "normal",
  "persona_metadata": {
    "age": 72,
    "dementia_stage": "mild",
    "mobility": "high",
    "lifestyle": "active"
  }
}
```

---

### D. 연속 데이터셋 예시

**30일 연속 데이터셋 설정 예시**
```json
{
  "patient_id": "patient-continuous-001",
  "persona_id": "persona-mild-active",
  "date_range": {
    "start": "2025-01-01",
    "end": "2025-01-30"
  },
  "sampling_interval": 5,
  "daily_sequence_count": 15,
  "pattern_variation": "medium",
  "include_events": true,
  "events": [
    {
      "date": "2025-01-10",
      "type": "hospital_visit",
      "duration": 2,
      "impact": "medium",
      "location": {
        "lat": 37.5765,
        "lng": 126.9880
      }
    },
    {
      "date": "2025-01-20",
      "type": "family_visit",
      "duration": 4,
      "impact": "low"
    }
  ],
  "progression_model": {
    "type": "gradual_decline",
    "parameters": {
      "mobility_decline": 2,
      "wandering_increase": 5
    }
  }
}
```

**생성된 연속 데이터셋 구조**
```json
{
  "patient_id": "patient-continuous-001",
  "persona_id": "persona-mild-active",
  "date_range": {
    "start": "2025-01-01T00:00:00Z",
    "end": "2025-01-30T23:59:59Z"
  },
  "total_sequences": 450,
  "total_locations": 27000,
  "sequences_by_date": {
    "2025-01-01": 15,
    "2025-01-02": 15,
    "2025-01-03": 15
  },
  "pattern_distribution": {
    "normal": 420,
    "anomaly": 20,
    "wandering": 10
  },
  "events": [
    {
      "date": "2025-01-10",
      "type": "hospital_visit",
      "sequences_affected": 3
    }
  ],
  "progression_summary": {
    "mobility_start": "high",
    "mobility_end": "medium",
    "wandering_risk_start": "low",
    "wandering_risk_end": "medium"
  }
}
```

---

**문서 버전:** 1.2  
**최종 수정일:** 2025년 1월  
**다음 검토 예정일:** 구현 시작 전

