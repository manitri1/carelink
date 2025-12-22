# 삼성 위치 추적 기기 등록 및 테스트 가이드

**작성일:** 2025년 11월  
**대상 기기:** 
- 갤럭시 스마트 태그2 (Galaxy SmartTag2)
- 갤럭시 워치 (Galaxy Watch) 시리즈
**프로토콜:** BLE (Bluetooth Low Energy) 5.0, UWB (Ultra-Wideband), GPS

---

## 📋 목차

1. [삼성 위치 추적 기기 개요](#1-삼성-위치-추적-기기-개요)
2. [시스템 구조](#2-시스템-구조)
3. [등록 절차](#3-등록-절차)
4. [API 엔드포인트](#4-api-엔드포인트)
5. [테스트 시나리오](#5-테스트-시나리오)
6. [데이터 형식](#6-데이터-형식)
7. [문제 해결](#7-문제-해결)

---

## 1. 삼성 위치 추적 기기 개요

### 1.1 갤럭시 스마트 태그2 (Galaxy SmartTag2)

#### 제품 정보

- **제품명:** Samsung Galaxy SmartTag2
- **통신 방식:** 
  - BLE (Bluetooth Low Energy) 5.0
  - UWB (Ultra-Wideband) - 정밀 위치 추적
- **배터리:** 내장 리튬 이온 배터리 (충전식, 약 1년 이상 사용 가능)
- **방수/방진:** IP67 등급 (일상적인 물/먼지 보호)
- **기능:**
  - 실시간 위치 추적 (BLE + UWB)
  - 정밀 위치 탐색 (UWB 기반 AR 길 찾기)
  - 배터리 상태 모니터링
  - 신호 강도 측정
  - SmartThings Find 네트워크 연동
  - 벨 울리기 기능

#### 기술 사양

- **BLE 프로토콜:** 표준 BLE 5.0
- **UWB 프로토콜:** IEEE 802.15.4z (Ultra-Wideband)
- **위치 정확도:** 
  - BLE 기반: 약 10-50m
  - UWB 기반: 약 10cm 이내 (근거리 정밀 탐색)
- **업데이트 주기:** 5초 ~ 1분 (설정에 따라)
- **통신 범위:** 
  - BLE: 약 120m (직선 거리)
  - UWB: 약 50m (정밀 탐색 범위)
- **배터리 수명:** 약 1년 이상 (일반 사용 기준)
- **충전 방식:** USB-C 충전 (내장 배터리)
- **기기 타입:** `BLE` (시스템 등록 시)

### 1.2 갤럭시 워치 (Galaxy Watch) 시리즈

#### 제품 정보

- **제품명:** Samsung Galaxy Watch (4/5/6 시리즈 및 기타 모델)
- **통신 방식:**
  - BLE (Bluetooth Low Energy) 5.0
  - GPS (Global Positioning System)
  - Wi-Fi (선택적)
  - LTE (선택적, 일부 모델)
- **배터리:** 내장 리튬 이온 배터리 (충전식, 약 1-2일 사용 가능)
- **방수/방진:** IP68 등급 또는 5ATM (수영 가능)
- **기능:**
  - 실시간 위치 추적 (GPS + BLE)
  - 고정밀 위치 추적 (GPS 기반)
  - 배터리 상태 모니터링
  - 심박수, 활동량 등 건강 데이터 (선택적)
  - SmartThings Find 네트워크 연동
  - 긴급 상황 감지 (낙상 감지 등)
  - SOS 기능

#### 기술 사양

- **GPS 프로토콜:** GPS, GLONASS, BeiDou, Galileo (다중 위성 시스템 지원)
- **BLE 프로토콜:** 표준 BLE 5.0
- **위치 정확도:**
  - GPS 기반: 약 3-5m (실외)
  - BLE 기반: 약 10-50m (실내/실외)
- **업데이트 주기:** 1초 ~ 30초 (설정에 따라)
- **통신 범위:**
  - GPS: 전 세계 (위성 신호 수신 가능한 곳)
  - BLE: 약 100m (스마트폰과의 연결)
- **배터리 수명:** 약 1-2일 (일반 사용 기준, 모델에 따라 다름)
- **충전 방식:** 무선 충전 (Qi 표준)
- **기기 타입:** `GPS` 또는 `BLE` (시스템 등록 시, GPS 우선 권장)

#### 갤럭시 워치 모델별 특징

| 모델 | GPS 지원 | LTE 지원 | 배터리 수명 | 추천 기기 타입 |
|------|---------|---------|------------|--------------|
| Galaxy Watch 4 | ✅ | 선택 | 1-2일 | `GPS` |
| Galaxy Watch 5 | ✅ | 선택 | 1-2일 | `GPS` |
| Galaxy Watch 6 | ✅ | 선택 | 1-2일 | `GPS` |
| Galaxy Watch Active | ✅ | ❌ | 1일 | `GPS` |
| Galaxy Watch Classic | ✅ | 선택 | 1-2일 | `GPS` |

**참고:** GPS가 지원되지 않는 환경에서는 자동으로 BLE로 전환됩니다.

### 1.3 SmartThings Find 네트워크

삼성 위치 추적 기기들은 SmartThings Find 네트워크를 통해 위치를 공유합니다:
- 삼성 기기 사용자들이 자동으로 기기 위치를 감지
- 익명으로 위치 정보를 네트워크에 공유
- 실시간 위치 업데이트 제공
- UWB 지원 기기에서 정밀 위치 탐색 가능 (스마트 태그2)
- GPS 기반 고정밀 위치 추적 (갤럭시 워치)

---

## 2. 시스템 구조

### 2.1 현재 구현 상태

```
[갤럭시 스마트 태그2]
    ↓ (BLE / UWB)
[SmartThings Find 네트워크]
    ↓ (HTTP API)
[CareLink 위치 수신 API]
    ↓
[데이터베이스 저장]
    ↓
[대시보드 표시]
```

### 2.2 데이터 흐름

1. **기기 등록** (`/api/devices` POST)
   - 환자와 스마트 태그 연결
   - deviceId, patientId, deviceType 저장

2. **위치 데이터 수신** (`/api/location/receive` POST)
   - 스마트 태그로부터 위치 데이터 수신
   - 데이터 검증 및 저장
   - 기기 상태 업데이트

3. **대시보드 표시**
   - 실시간 위치 표시
   - 배터리 상태 모니터링
   - 위치 이력 조회

### 2.3 지원 기기 타입

현재 시스템에서 지원하는 기기 타입:
- `BLE`: Bluetooth Low Energy (삼성 스마트 태그 포함)
- `LoRa`: LoRaWAN 기반 장거리 통신
- `GPS`: GPS 직접 수신 기기 (갤럭시 워치 포함)

**기기별 등록 타입:**
- **갤럭시 스마트 태그2:** `BLE` 타입으로 등록 (UWB는 BLE와 함께 동작하며, 정밀 탐색 시 자동으로 활용)
- **갤럭시 워치:** `GPS` 타입으로 등록 권장 (GPS가 지원되지 않는 환경에서는 BLE로 자동 전환)

---

## 3. 등록 절차

### 3.1 사전 준비

1. **환자 등록**
   - 보호자 계정으로 로그인
   - `/caregiver` 페이지에서 환자 등록
   - 환자 ID 확인

2. **기기 준비**

   **갤럭시 스마트 태그2:**
   - 갤럭시 스마트 태그2 배터리 상태 확인 (충전 필요 시 USB-C로 충전)
   - SmartThings 앱에서 태그 등록 (선택사항)
   - 태그의 고유 ID 확인
   - UWB 지원 기기인지 확인 (정밀 탐색 기능 사용 시)

   **갤럭시 워치:**
   - 갤럭시 워치 배터리 상태 확인 (충전 필요 시 무선 충전)
   - 스마트폰과 페어링 완료
   - GPS 설정 활성화 확인
   - SmartThings Find 기능 활성화
   - 워치의 고유 ID 확인 (시리얼 번호 또는 MAC 주소)

### 3.2 기기 등록 방법

#### 방법 1: 웹 UI를 통한 등록 (권장)

1. **설정 페이지 접속**
   - 로그인 후 `/settings` 접속
   - "기기 연동" 섹션으로 이동

2. **기기 정보 입력**

   **갤럭시 스마트 태그2:**
   - 환자 선택
   - 기기 ID 입력 (스마트 태그2 고유 ID, 예: `galaxy-smarttag2-001`)
   - 기기 타입: `BLE` 선택 (UWB는 BLE와 함께 동작)
   - 배터리 레벨 입력 (선택사항)
   - "등록" 버튼 클릭

   **갤럭시 워치:**
   - 환자 선택
   - 기기 ID 입력 (워치 고유 ID, 예: `galaxy-watch-001` 또는 시리얼 번호)
   - 기기 타입: `GPS` 선택 (GPS 우선, BLE 자동 전환)
   - 배터리 레벨 입력 (선택사항)
   - "등록" 버튼 클릭

3. **등록 확인**
   - 기기 목록에 새로 등록된 기기 표시
   - 배터리 상태 확인
   - 기기 타입 확인

#### 방법 2: API를 통한 직접 등록

**갤럭시 스마트 태그2 등록:**
```bash
curl -X POST http://localhost:3000/api/devices \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "patientId": "patient-id-here",
    "deviceId": "galaxy-smarttag2-001",
    "deviceType": "BLE",
    "batteryLevel": 100,
    "isActive": true
  }'
```

**갤럭시 워치 등록:**
```bash
curl -X POST http://localhost:3000/api/devices \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "patientId": "patient-id-here",
    "deviceId": "galaxy-watch-001",
    "deviceType": "GPS",
    "batteryLevel": 80,
    "isActive": true
  }'
```

---

## 4. API 엔드포인트

### 4.1 기기 등록 API

**엔드포인트:** `POST /api/devices`

**요청 헤더:**
```
Authorization: Bearer {access_token}
Content-Type: application/json
```

**요청 본문:**
```json
{
  "patientId": "string (필수)",
  "deviceId": "string (필수)",
  "deviceType": "BLE" | "LoRa" | "GPS",
  "batteryLevel": "number (0-100, 선택, 기본값: 100)",
  "isActive": "boolean (선택, 기본값: true)"
}
```

**기기 타입 선택 가이드:**
- `BLE`: 갤럭시 스마트 태그2, BLE 전용 기기
- `GPS`: 갤럭시 워치, GPS 지원 기기 (권장)
- `LoRa`: LoRaWAN 기반 장거리 통신 기기

**응답 (성공):**
```json
{
  "device": {
    "id": "device-uuid",
    "patientId": "patient-id",
    "deviceId": "galaxy-smarttag2-001",
    "deviceType": "BLE",
    "batteryLevel": 100,
    "lastSeen": "2025-11-15T10:30:00Z",
    "isActive": true,
    "createdAt": "2025-11-15T10:30:00Z",
    "updatedAt": "2025-11-15T10:30:00Z"
  }
}
```

**에러 응답:**
- `400`: 필수 필드 누락
- `401`: 인증 토큰 없음 또는 유효하지 않음
- `500`: 서버 오류

### 4.2 위치 데이터 수신 API

**엔드포인트:** `POST /api/location/receive`

**요청 헤더:**
```
Content-Type: application/json
```

**요청 본문:**
```json
{
    "deviceId": "galaxy-smarttag2-001",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "altitude": 50.5,
    "accuracy": 10.0,
    "timestamp": "2025-11-15T10:30:00Z",
    "speed": 0.0,
    "heading": 0.0
  },
  "batteryLevel": 85,
  "signalStrength": -65,
  "temperature": 25.0
}
```

**필수 필드:**
- `deviceId`: 기기 고유 ID
- `location.latitude`: 위도 (-90 ~ 90)
- `location.longitude`: 경도 (-180 ~ 180)

**선택 필드:**
- `location.altitude`: 고도 (미터)
- `location.accuracy`: 정확도 (미터)
- `location.timestamp`: 타임스탬프 (ISO 8601)
- `location.speed`: 속도 (m/s)
- `location.heading`: 방향 (도)
- `batteryLevel`: 배터리 레벨 (0-100)
- `signalStrength`: 신호 강도 (dBm)
- `temperature`: 온도 (섭씨)

**응답 (성공):**
```json
{
  "success": true,
  "locationLog": {
    "id": "location-log-uuid",
    "timestamp": "2025-11-15T10:30:00Z"
  }
}
```

**에러 응답:**
- `400`: 잘못된 데이터 형식 또는 필수 필드 누락
- `404`: 기기를 찾을 수 없음 (등록되지 않은 deviceId)
- `500`: 서버 오류

### 4.3 기기 목록 조회 API

**엔드포인트:** `GET /api/devices?patientId={patientId}`

**요청 헤더:**
```
Authorization: Bearer {access_token}
```

**응답:**
```json
{
  "devices": [
    {
      "id": "device-uuid",
      "patientId": "patient-id",
      "deviceId": "galaxy-smarttag2-001",
      "deviceType": "BLE",
      "batteryLevel": 85,
      "lastSeen": "2025-11-15T10:30:00Z",
      "isActive": true,
      "createdAt": "2025-11-15T10:00:00Z",
      "updatedAt": "2025-11-15T10:30:00Z"
    }
  ]
}
```

---

## 5. 테스트 시나리오

### 5.1 기본 등록 테스트

**목적:** 삼성 위치 추적 기기를 시스템에 등록

**전제조건:**
- 보호자 계정으로 로그인
- 환자가 등록되어 있음
- 기기의 고유 ID 확인

#### 5.1.1 갤럭시 스마트 태그2 등록 테스트

**테스트 단계:**

1. **환자 확인**
   ```bash
   # 환자 목록 조회
   GET /api/patients
   Authorization: Bearer {token}
   ```

2. **기기 등록**
   ```bash
   POST /api/devices
   Authorization: Bearer {token}
   Content-Type: application/json
   
   {
     "patientId": "patient-123",
     "deviceId": "galaxy-smarttag2-001",
     "deviceType": "BLE",
     "batteryLevel": 100,
     "isActive": true
   }
   ```

3. **등록 확인**
   ```bash
   GET /api/devices?patientId=patient-123
   Authorization: Bearer {token}
   ```

**예상 결과:**
- ✅ 기기 등록 성공 (201 Created)
- ✅ 기기 목록에 새 기기 표시
- ✅ deviceType이 "BLE"로 설정됨

#### 5.1.2 갤럭시 워치 등록 테스트

**테스트 단계:**

1. **환자 확인**
   ```bash
   # 환자 목록 조회
   GET /api/patients
   Authorization: Bearer {token}
   ```

2. **기기 등록**
   ```bash
   POST /api/devices
   Authorization: Bearer {token}
   Content-Type: application/json
   
   {
     "patientId": "patient-123",
     "deviceId": "galaxy-watch-001",
     "deviceType": "GPS",
     "batteryLevel": 80,
     "isActive": true
   }
   ```

3. **등록 확인**
   ```bash
   GET /api/devices?patientId=patient-123
   Authorization: Bearer {token}
   ```

**예상 결과:**
- ✅ 기기 등록 성공 (201 Created)
- ✅ 기기 목록에 새 기기 표시
- ✅ deviceType이 "GPS"로 설정됨
- ✅ GPS 기반 고정밀 위치 추적 가능

### 5.2 위치 데이터 수신 테스트

**목적:** 스마트 태그로부터 위치 데이터 수신 및 저장

**전제조건:**
- 기기가 등록되어 있음
- deviceId 확인

**테스트 단계:**

1. **위치 데이터 전송**
   ```bash
   POST /api/location/receive
   Content-Type: application/json
   
   {
     "deviceId": "galaxy-smarttag2-001",
     "location": {
       "latitude": 37.5665,
       "longitude": 126.9780,
       "accuracy": 10.0,
       "timestamp": "2025-11-15T10:30:00Z"
     },
     "batteryLevel": 85,
     "signalStrength": -65
   }
   ```

2. **대시보드에서 확인**
   - `/dashboard` 접속
   - 환자 선택
   - 지도에서 위치 마커 확인
   - 배터리 상태 확인

**예상 결과:**
- ✅ 위치 데이터 저장 성공 (201 Created)
- ✅ 대시보드에 위치 표시
- ✅ 배터리 레벨 업데이트
- ✅ 기기 lastSeen 시간 업데이트

### 5.3 연속 위치 업데이트 테스트

**목적:** 5초 주기로 위치 데이터 업데이트

**전제조건:**
- 기기가 등록되어 있음
- 대시보드 접속

**테스트 단계:**

1. **초기 위치 전송**
   ```json
   {
     "deviceId": "galaxy-smarttag2-001",
     "location": {
       "latitude": 37.5665,
       "longitude": 126.9780
     },
     "batteryLevel": 85
   }
   ```

2. **5초 후 새 위치 전송**
   ```json
   {
     "deviceId": "galaxy-smarttag2-001",
     "location": {
       "latitude": 37.5670,
       "longitude": 126.9785
     },
     "batteryLevel": 84
   }
   ```

3. **대시보드에서 실시간 업데이트 확인**

**예상 결과:**
- ✅ 지도상 마커가 새 위치로 이동
- ✅ 위치 이력에 새 데이터 추가
- ✅ 배터리 레벨 감소 반영

### 5.4 에러 케이스 테스트

#### 5.4.1 미등록 기기 테스트

**목적:** 등록되지 않은 기기의 위치 데이터 수신 시도

**테스트:**
```bash
POST /api/location/receive
{
  "deviceId": "unregistered-device",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780
  }
}
```

**예상 결과:**
- ❌ 404 또는 400 에러
- 에러 메시지: "Device not found: unregistered-device"

#### 5.4.2 잘못된 좌표 테스트

**목적:** 유효하지 않은 좌표 값 검증

**테스트:**
```bash
POST /api/location/receive
{
    "deviceId": "galaxy-smarttag2-001",
  "location": {
    "latitude": 200,  // 범위 초과
    "longitude": -200  // 범위 초과
  }
}
```

**예상 결과:**
- ❌ 400 Bad Request
- 에러 메시지: "Invalid location data: latitude out of range"

#### 5.4.3 필수 필드 누락 테스트

**목적:** 필수 필드 검증

**테스트:**
```bash
POST /api/location/receive
{
  "deviceId": "samsung-smarttag-001"
  // location 필드 누락
}
```

**예상 결과:**
- ❌ 400 Bad Request
- 에러 메시지: "Valid latitude and longitude are required"

---

## 6. 데이터 형식

### 6.1 기기 등록 데이터

```typescript
interface DeviceRegistration {
  patientId: string;        // 환자 ID (필수)
  deviceId: string;          // 스마트 태그 고유 ID (필수)
  deviceType: "BLE";        // 기기 타입 (필수, 삼성 스마트 태그는 "BLE")
  batteryLevel?: number;     // 배터리 레벨 (0-100, 선택)
  isActive?: boolean;        // 활성 상태 (선택, 기본값: true)
}
```

### 6.2 위치 데이터 형식

```typescript
interface LocationData {
  deviceId: string;          // 기기 ID (필수)
  location: {
    latitude: number;        // 위도 -90 ~ 90 (필수)
    longitude: number;       // 경도 -180 ~ 180 (필수)
    altitude?: number;       // 고도 (미터, 선택)
    accuracy?: number;       // 정확도 (미터, 선택)
    timestamp?: string;      // ISO 8601 형식 (선택)
    speed?: number;          // 속도 (m/s, 선택)
    heading?: number;        // 방향 (도, 선택)
  };
  batteryLevel?: number;     // 배터리 레벨 (0-100, 선택)
  signalStrength?: number;    // 신호 강도 (dBm, 선택)
  temperature?: number;       // 온도 (섭씨, 선택)
}
```

### 6.3 기기별 데이터 매핑

#### 6.3.1 갤럭시 스마트 태그2 데이터 매핑

| SmartThings Find 데이터 | CareLink 필드 | 설명 |
|------------------------|--------------|------|
| `deviceId` | `deviceId` | 태그 고유 ID |
| `location.lat` | `location.latitude` | 위도 |
| `location.lng` | `location.longitude` | 경도 |
| `location.accuracy` | `location.accuracy` | 위치 정확도 (UWB 사용 시 더 정밀) |
| `battery` | `batteryLevel` | 배터리 레벨 (0-100) |
| `rssi` | `signalStrength` | 신호 강도 (dBm) |
| `uwbEnabled` | - | UWB 활성화 여부 (향후 지원 예정) |
| `timestamp` | `location.timestamp` | 위치 수신 시간 |

**UWB 데이터 처리:**
- UWB를 사용하는 경우 `location.accuracy` 값이 더 정밀함 (10cm 이내)
- 근거리 탐색 시 UWB 데이터가 우선적으로 사용됨
- 원거리 탐색 시 BLE 데이터가 사용됨

#### 6.3.2 갤럭시 워치 데이터 매핑

| SmartThings Find / GPS 데이터 | CareLink 필드 | 설명 |
|------------------------------|--------------|------|
| `deviceId` | `deviceId` | 워치 고유 ID |
| `location.lat` | `location.latitude` | 위도 (GPS 기반) |
| `location.lng` | `location.longitude` | 경도 (GPS 기반) |
| `location.accuracy` | `location.accuracy` | 위치 정확도 (GPS: 3-5m) |
| `location.altitude` | `location.altitude` | 고도 (GPS 기반) |
| `location.speed` | `location.speed` | 속도 (m/s) |
| `location.heading` | `location.heading` | 방향 (도) |
| `battery` | `batteryLevel` | 배터리 레벨 (0-100) |
| `rssi` | `signalStrength` | 신호 강도 (dBm, BLE 사용 시) |
| `timestamp` | `location.timestamp` | 위치 수신 시간 |
| `heartRate` | - | 심박수 (선택적, 향후 지원 예정) |
| `fallDetection` | - | 낙상 감지 (선택적, 향후 지원 예정) |

**GPS 데이터 처리:**
- GPS를 사용하는 경우 `location.accuracy` 값이 더 정밀함 (3-5m)
- 실외 환경에서 GPS 데이터가 우선적으로 사용됨
- 실내 환경에서는 자동으로 BLE로 전환
- GPS 신호가 약한 경우 BLE 데이터로 보완

---

## 7. 문제 해결

### 7.1 일반적인 문제

#### 문제 1: 기기를 찾을 수 없음

**증상:**
```
Error: Device not found: galaxy-smarttag2-001
```

**해결 방법:**
1. 기기가 등록되어 있는지 확인
   ```bash
   GET /api/devices?patientId={patientId}
   ```
2. deviceId가 정확한지 확인 (대소문자 구분)
3. 기기 등록 API를 다시 호출

#### 문제 2: 위치 데이터가 저장되지 않음

**증상:**
- API 호출은 성공하지만 대시보드에 표시되지 않음

**해결 방법:**
1. 데이터베이스 연결 확인
2. 위치 데이터 검증 로그 확인
3. 환자 ID와 기기 연결 확인

#### 문제 3: 배터리 레벨이 업데이트되지 않음

**증상:**
- 위치는 업데이트되지만 배터리 레벨이 변경되지 않음

**해결 방법:**
1. 요청 본문에 `batteryLevel` 필드 포함 확인
2. 기기 업데이트 로직 확인
3. 데이터베이스 트랜잭션 확인

### 7.2 디버깅 팁

#### 로그 확인

서버 콘솔에서 다음 로그 확인:
```
[Location] 위치 데이터 수신: deviceId=galaxy-smarttag2-001
[Location] 위치 데이터 검증: valid=true
[Location] 위치 정확도: 0.1m (UWB 사용)
[Location] 위치 로그 저장 완료: id=location-log-uuid
[Device] 기기 정보 업데이트: batteryLevel=85
```

#### API 테스트 도구

- **Postman**: API 엔드포인트 테스트
- **curl**: 명령줄에서 빠른 테스트
- **브라우저 개발자 도구**: 네트워크 탭에서 요청/응답 확인

#### 데이터베이스 확인

Supabase 대시보드에서 직접 확인:
```sql
-- 등록된 기기 확인
SELECT * FROM devices WHERE device_id = 'galaxy-smarttag2-001';

-- 위치 로그 확인 (정확도 순으로 정렬하여 UWB 데이터 확인)
SELECT * FROM location_logs 
WHERE device_id = (SELECT id FROM devices WHERE device_id = 'galaxy-smarttag2-001')
ORDER BY timestamp DESC, accuracy ASC
LIMIT 10;
```

### 7.3 성능 최적화

#### 위치 데이터 업데이트 주기

- **권장 주기:** 5-10초
- **최소 주기:** 1초 (과도한 요청 방지)
- **최대 주기:** 60초 (실시간성 유지)

#### 배치 처리

여러 위치 데이터를 한 번에 전송:
```json
{
  "deviceId": "galaxy-smarttag2-001",
  "locations": [
    {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-11-15T10:30:00Z"
    },
    {
      "latitude": 37.5670,
      "longitude": 126.9785,
      "timestamp": "2025-11-15T10:30:05Z"
    }
  ],
  "batteryLevel": 85
}
```

> **참고:** 현재는 단일 위치만 지원하며, 배치 처리는 향후 구현 예정입니다.

---

## 8. 향후 개선 사항

### 8.1 SmartThings Find API 직접 연동

현재는 수동으로 위치 데이터를 전송하지만, 향후 SmartThings Find API를 직접 연동하여:
- 자동 위치 업데이트
- 실시간 알림
- 네트워크 기반 위치 추적

### 8.2 배터리 경고 시스템

- 배터리 20% 이하 시 경고 알림
- 배터리 교체 주기 예측
- 배터리 상태 대시보드

### 8.3 위치 정확도 개선

- **UWB 정밀 탐색 기능 활용**
  - 근거리에서 10cm 이내 정확도 제공
  - AR 기반 길 찾기 기능 연동
- GPS 데이터와 BLE/UWB 데이터 융합
- 다중 신호 소스 기반 위치 보정
- 실내/실외 위치 구분
- UWB 지원 기기 감지 및 자동 전환

---

## 9. 참고 자료

### 9.1 관련 문서

- [CareLink API 문서](./api.md) (작성 예정)
- [위치 데이터 수집 시스템 설계](./design.md)
- [테스트 케이스](./usecase_test1.md)

### 9.2 외부 자료

- [Samsung SmartThings Find 공식 문서](https://developer.samsung.com/smartthings)
- [BLE 5.0 스펙](https://www.bluetooth.com/specifications/specs/core-specification-5-0/)
- [SmartThings Find API 가이드](https://developer.samsung.com/smartthings/find)

---

## 10. 체크리스트

### 등록 전 확인사항

**공통:**
- [ ] 환자가 등록되어 있음
- [ ] 보호자 계정으로 로그인됨
- [ ] 기기 고유 ID 확인

**갤럭시 스마트 태그2:**
- [ ] 스마트 태그2 배터리 상태 확인 (충전 필요 시 USB-C로 충전)
- [ ] UWB 지원 기기 확인 (정밀 탐색 기능 사용 시)

**갤럭시 워치:**
- [ ] 워치 배터리 상태 확인 (충전 필요 시 무선 충전)
- [ ] 스마트폰과 페어링 완료
- [ ] GPS 설정 활성화 확인
- [ ] SmartThings Find 기능 활성화

### 등록 후 확인사항

**공통:**
- [ ] 기기가 목록에 표시됨
- [ ] 배터리 레벨이 정확히 표시됨
- [ ] 위치 데이터 수신 테스트 성공

**갤럭시 스마트 태그2:**
- [ ] deviceType이 "BLE"로 설정됨
- [ ] UWB 정밀 탐색 기능 확인 (지원 기기인 경우)

**갤럭시 워치:**
- [ ] deviceType이 "GPS"로 설정됨
- [ ] GPS 위치 추적 정상 작동 확인
- [ ] 실내/실외 자동 전환 확인

### 테스트 완료 확인사항

- [ ] 위치 데이터가 정상적으로 저장됨
- [ ] 대시보드에 위치가 표시됨
- [ ] 배터리 레벨이 업데이트됨
- [ ] 위치 이력이 정상적으로 조회됨

---

**문서 버전:** 3.0  
**최종 수정일:** 2025년 11월  
**작성자:** CareLink 개발팀  
**업데이트 내용:** 
- 갤럭시 스마트 태그2 (Galaxy SmartTag2) 지원 추가
- 갤럭시 워치 (Galaxy Watch) 시리즈 지원 추가
- GPS 기반 위치 추적 기능 추가

