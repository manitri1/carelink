# 📋 AI 기반 치매 실종 예방·구조 플랫폼 개발 계획서

**프로젝트명:** AI 기반 치매 실종 예방·구조 플랫폼 (MINDNET)  
**작성일:** 2025년 11월  
**참조 문서:** PRD, FRS, IA, Design, UseCase, SSD, RD_plan

---

## 📌 개요

본 문서는 AI 기반 치매 실종 예방·구조 플랫폼의 개발을 3단계로 나누어 체계적으로 진행하기 위한 작업 계획서입니다.

### 핵심 목표
- 실시간 위치 기반 보호 시스템 구축
- AI 예측을 통한 조기 대응 체계 구축
- 사회적 안전망을 통한 공동 대응 시스템 구축

### 기술 스택
- **Frontend:** React.js, Next.js, TailwindCSS, shadcn-ui
- **Backend:** FastAPI, Node.js
- **Database:** PostgreSQL + TimescaleDB (Supabase)
- **AI/ML:** PyTorch, scikit-learn
- **통신:** WebSocket, MQTT, Redis Pub/Sub (이벤트 버스)
- **보안:** OAuth2.0, JWT, AES-256
- **아키텍처:** 마이크로서비스 (F3, F4, F5 분리)

**참고:** F3 (AI 서비스), F4 (Geo-fencing 서비스), F5 (긴급 신고 서비스)는 별도의 마이크로서비스로 분리되어 개발됩니다. 상세 내용은 `MICROSERVICES_ARCHITECTURE_PLAN.md`를 참조하세요.

---

## 🎯 1단계: 기초 인프라 및 핵심 기능 구축

**기간:** 약 3-4개월  
**목표:** 기본 플랫폼 인프라 구축 및 핵심 모니터링 기능 구현  
**진행 상태:** ✅ 완료

### 1.1 인증 및 권한 관리 시스템 (F1)

#### 작업 항목
- [x] OAuth2.0 기반 인증 시스템 구축
- [x] JWT 토큰 발급 및 관리
- [x] RBAC(Role-Based Access Control) 구현
  - 보호자 (Caregiver)
  - 관제요원 (Operator)
  - 일반사용자 (User)
- [ ] 2FA (2단계 인증) 구현 (선택사항, 향후 구현)
- [x] 비밀번호 정책 적용 (최소 10자)
- [x] 세션 관리 및 자동 로그아웃

#### 기술 요구사항
- 비밀번호 재시도 3회 초과 시 계정 잠금
- JWT 토큰 갱신 주기 10분
- 모든 통신 TLS 1.3 암호화

#### 산출물
- 인증 API 엔드포인트
- 권한 관리 모듈
- 로그인/회원가입 UI

---

### 1.2 기본 페이지 및 레이아웃 구축

#### 작업 항목
- [x] 홈 페이지 (`/`)
  - Hero 섹션 (이미지: `https://picsum.photos/1920/800`)
  - 서비스 소개 카드 (3개)
  - CTA 버튼 ("시작하기")
- [x] 로그인 페이지 (`/auth/login`)
  - 이메일/비밀번호 입력 폼
  - 비밀번호 찾기 링크
  - 회원가입 링크
- [x] 레이아웃 컴포넌트
  - Topbar (로고, 사용자 프로필, 알림 아이콘)
  - Sidebar (내비게이션 메뉴)
  - Footer (법적 고지, 연락처)

#### 디자인 요구사항
- TailwindCSS 컬러 팔레트 적용
- 반응형 디자인 (모바일/태블릿/데스크탑)
- WCAG 2.2 Level AA 접근성 준수

#### 산출물
- 홈 페이지 컴포넌트
- 로그인 페이지 컴포넌트
- 공통 레이아웃 컴포넌트

---

### 1.3 위치 데이터 수집 및 저장 시스템 (F2)

#### 작업 항목
- [x] 스마트 태그 데이터 수신 API 구축
- [x] 위치 데이터 정규화 및 검증
- [x] PostgreSQL + TimescaleDB 스키마 설계 (Supabase 구현 완료)
  - 위치 로그 테이블
  - 환자 정보 테이블
  - 기기 정보 테이블
- [x] 실시간 위치 데이터 저장 (5초 주기)
- [x] 배터리 잔량 모니터링
- [x] 통신 오류 처리 (10초 간격 재시도)
- [ ] **실제 기기 자동 연동 (향후 구현)**
  - [ ] SmartThings Find API 연동
  - [ ] OAuth 2.0 인증 구현
  - [ ] 백그라운드 서비스/크론잡 구현
  - [ ] 웹훅 수신 기능 (선택사항)

#### 기술 요구사항
- 실시간 응답 지연 ≤ 1.5초
- 위치 데이터 암호화 저장 (AES-256)
- 데이터 보관: 실시간 데이터 30일, 로그 데이터 1년
- **현재 제한사항:** 수동 데이터 전송만 가능 (실제 기기 자동 연동 미구현)

#### 산출물
- 위치 데이터 수집 API
- 데이터베이스 스키마
- 데이터 검증 모듈
- **향후:** SmartThings API 클라이언트, 백그라운드 서비스

#### 참고사항
- 현재는 수동으로 위치 데이터를 전송하는 방식으로만 동작
- 실제 기기(스마트 태그, 갤럭시 워치)에서 자동으로 데이터를 수신하려면 SmartThings Find API 연동이 필요
- 상세 가이드는 `DEVICE_INTEGRATION_STATUS.md` 참조

---

### 1.4 기본 대시보드 구현 (F7 - 기본 버전)

#### 작업 항목
- [x] 대시보드 페이지 (`/dashboard`)
- [x] 지도 뷰 컴포넌트 (MapView)
  - OpenStreetMap 연동 (react-leaflet)
  - 환자 위치 마커 표시
  - 실시간 위치 업데이트 (5초 주기)
- [x] 실시간 상태 카드 (StatusCard)
  - 환자 현재 위치
  - 배터리 잔량
  - 마지막 업데이트 시간
- [x] 기본 알림 패널 (AlertPanel)
- [x] 레이아웃 구성
  - 상단바: 10%
  - 좌측 사이드바: 15%
  - 메인 뷰 (지도 + 패널): 75%

#### 디자인 요구사항
- Primary 색상 (#2563EB) 적용
- 지도 중심 UI
- 반응형 레이아웃 (모바일: 햄버거 메뉴)

#### 산출물
- 대시보드 페이지
- MapView 컴포넌트
- StatusCard 컴포넌트
- AlertPanel 컴포넌트

---

### 1.5 보호자 관리 기본 기능

#### 작업 항목
- [x] 보호자 관리 페이지 (`/caregiver`)
- [x] 환자 등록/수정 기능
  - 환자 정보 입력 폼
  - 기본 정보 저장
- [x] 환자 리스트 표시
- [x] 환자 상세 정보 패널 (기본 버전)
- [ ] 프로필 사진 업로드 (향후 구현)

#### 산출물
- 보호자 관리 페이지
- 환자 등록/수정 폼
- 환자 리스트 컴포넌트

---

### 1.6 설정 페이지 기본 기능

#### 작업 항목
- [x] 설정 페이지 (`/settings`)
- [x] 계정 설정 섹션
- [x] 계정 보안 섹션 (비밀번호 변경)
- [x] 기본 알림 설정 (토글 스위치)
- [x] 기기 연동 UI (스마트 태그 등록 버튼)
- [x] 개인정보 보호 정책 링크

#### 산출물
- 설정 페이지
- 계정 설정 컴포넌트
- 계정 보안 컴포넌트
- 알림 설정 컴포넌트
- 개인정보 보호 컴포넌트

---

### 1단계 완료 기준
- ✅ 사용자 인증 및 권한 관리 완료
- ✅ 기본 페이지 및 레이아웃 구축 완료
- ✅ 위치 데이터 수집 및 저장 시스템 동작 (수동 전송 방식)
- ✅ 기본 대시보드에서 환자 위치 실시간 표시 가능
- ✅ 환자 등록 및 기본 정보 관리 가능
- ✅ 설정 페이지 기본 기능 완료
- ⚠️ 실제 기기 자동 연동은 미구현 (향후 개발 예정)

### 1단계 진행 상태: ✅ 완료 (기본 기능)
**참고:** 실제 기기에서 자동으로 데이터를 수신하는 기능은 향후 SmartThings Find API 연동 개발이 필요합니다.

---

## 🚀 2단계: AI 기능 및 고급 기능 추가

**기간:** 약 4-5개월  
**목표:** AI 기반 예측 기능 및 고급 모니터링 기능 구현

### 2.0 실제 기기 자동 연동 (선택사항, 1단계 보완)

#### 작업 항목
- [x] **SmartThings Find API 연동**
  - [x] OAuth 인증 플로우 구현
  - [x] 토큰 저장 및 관리 (Supabase + 인메모리 폴백)
  - [x] 토큰 갱신 로직
  - [ ] 토큰 암호화 (향후 구현 필요)
  - [ ] Samsung Developers 계정 생성 및 앱 등록 (수동 작업 필요)
  - [ ] OAuth 2.0 클라이언트 ID/Secret 발급 (수동 작업 필요)
- [x] **SmartThings API 클라이언트 구현**
  - [x] 기기 목록 조회 API
  - [x] 기기 위치 조회 API
  - [x] 기기 상태 조회 API
  - [x] 에러 처리 및 재시도 로직
  - [x] Rate limiting 처리
- [x] **백그라운드 서비스 구현**
  - [x] 등록된 기기 목록 조회
  - [x] 주기적 위치 데이터 폴링 (30초 간격, Vercel Cron)
  - [x] 위치 데이터를 `/api/location/receive`로 전송
  - [x] 에러 처리 및 로깅
- [x] **웹훅 수신 기능 (선택사항)**
  - [x] 웹훅 엔드포인트 구현
  - [ ] 웹훅 검증 (향후 구현 필요)
  - [x] 실시간 위치 업데이트 처리
- [x] **설정 UI 구현**
  - [x] SmartThings 연결/해제 UI
  - [x] 연결 상태 확인
  - [x] 수동 동기화 버튼

#### 기술 요구사항
- API 호출 제한 처리 (Rate limiting)
- 토큰 보안 (암호화 저장)
- 적절한 폴링 간격 설정 (5-30초 권장)
- 에러 처리 및 재시도 로직

#### 산출물
- ✅ SmartThings API 클라이언트 (`src/lib/smartthings/api.ts`)
- ✅ OAuth 인증 모듈 (`src/lib/smartthings/auth.ts`)
- ✅ 토큰 저장 및 관리 (`src/lib/smartthings/db.ts`)
- ✅ 백그라운드 서비스 (`src/app/api/cron/sync-devices/route.ts`)
- ✅ 웹훅 수신 엔드포인트 (`src/app/api/webhooks/smartthings/route.ts`)
- ✅ 설정 UI (`src/components/settings/smartthings-settings.tsx`)
- ✅ 데이터베이스 마이그레이션 (`supabase/migrations/20251115000000_create_smartthings_tokens.sql`)
- ✅ 연동 가이드 문서 (`SMARTTHINGS_INTEGRATION_GUIDE.md`)

#### 참고사항
- ✅ **구현 완료:** 기본 기능 구현 완료
- ⚠️ **수동 작업 필요:** Samsung Developers 계정 생성 및 OAuth 클라이언트 발급
- ⚠️ **향후 개선 필요:** 토큰 암호화, 웹훅 서명 검증
- 상세 가이드는 `SMARTTHINGS_INTEGRATION_GUIDE.md` 참조
- 기존 가이드는 `DEVICE_INTEGRATION_STATUS.md` 참조

---

### 2.1 AI 배회 패턴 분석 시스템 (F3)

**프로젝트:** `carelink-ai-service` (별도 마이크로서비스)

#### 작업 항목
- [x] **마이크로서비스 프로젝트 설정**
  - [x] FastAPI 프로젝트 생성 (`carelink-ai-service`)
  - [x] 이벤트 버스 연동 (Redis Pub/Sub)
  - [x] 독립 실행 환경 구성
- [~] **AI 모델 개발 환경 구축**
  - [x] PyTorch 환경 설정
  - [~] 학습 데이터 수집 및 전처리 (구현 완료, 학습 데이터 상태 불명확)
- [~] **LSTM/GRU 기반 시계열 분석 모델 개발**
  - [x] 모델 구조 구현 완료 (`app/models/lstm_model.py`)
  - [~] 정상 이동 패턴 학습 (구현 완료, 학습 상태 불명확)
  - [~] 비정상 이동 패턴 감지 (구현 완료, 학습 상태 불명확)
- [~] **Isolation Forest 기반 이상 탐지 모델**
  - [x] 모델 구현 완료 (`app/models/isolation_forest.py`)
  - [~] 모델 학습 상태 불명확
- [x] **실시간 예측 API 구축**
  - [x] `POST /api/v1/predict` 엔드포인트 (포트 8000)
  - [x] 위치 로그 입력
  - [x] 위험 점수 계산
  - [x] 이상 패턴 발생 여부 판단
- [x] **이벤트 구독 구현**
  - [x] `location.received` 이벤트 구독 (`app/services/event_subscriber.py`)
  - [x] 예측 결과 `ai.prediction` 이벤트 발행
- [~] **모델 성능 검증**
  - [~] 정확도 ≥ 93% (테스트 리포트 존재, 목표치 달성 여부 불명확)
  - [~] False Positive ≤ 10% (테스트 리포트 존재, 목표치 달성 여부 불명확)
- [x] **문서화**
  - [x] 시스템 개요 문서 (`doc/SYSTEM_OVERVIEW.md`)
  - [x] 테스트 리포트 (`tests/test_report.md`)
  - [x] 발표용 보고서 (`doc/PRESENTATION_REPORT.md`)
  - [x] Gamma 슬라이드 자료 (`doc/GAMMA_SLIDES.md`)

#### 기술 요구사항
- **프레임워크:** FastAPI (Python 3.10+)
- **AI/ML:** PyTorch, scikit-learn
- **이벤트 버스:** Redis Pub/Sub
- 데이터 누락 시 최근 5분 평균값 보정
- 예측 결과 실시간 전송 (지연 ≤ 1.5초)
- 독립 실행 가능 (포트 8000)

#### 산출물
- AI 예측 모델 (v1.0)
- 예측 API 엔드포인트 (`carelink-ai-service`)
- 이벤트 구독자 구현
- 모델 성능 리포트
- 독립 실행 가능한 마이크로서비스

---

### 2.2 Geo-fencing 경보 시스템 (F4)

**프로젝트:** `carelink-geofencing-service` (별도 마이크로서비스)

#### 작업 항목
- [x] **마이크로서비스 프로젝트 설정**
  - [x] Next.js 프로젝트 생성 (`carelink-geofencing-service`)
  - [x] 이벤트 버스 연동 (Redis Pub/Sub)
  - [x] 독립 실행 환경 구성 (포트 3001)
- [x] **Geo-fence 설정 UI**
  - [x] 지도에서 안전 구역 그리기 (`src/components/geofencing/geofence-editor.tsx`)
  - [x] 반경 설정 또는 폴리곤 영역 설정 (react-leaflet-draw 사용)
  - [x] GeoJSON 형식 저장 (Geo-fencing 서비스 API 연동)
  - [x] Geo-fence 설정 페이지 (`src/components/geofencing/geofence-settings.tsx`)
  - [x] 설정 페이지에 안전 구역 탭 추가
- [x] **Geo-fencing 엔진 구현**
  - [x] 환자 좌표와 경계선 비교 (`src/lib/geofencing/engine.ts`)
  - [x] 거리 계산 알고리즘 (Haversine, Point-in-Polygon) (Turf.js 사용)
  - [x] 경계선 이탈 감지
- [x] **API 엔드포인트 구현**
  - [x] `GET /api/v1/geofences` - Geo-fence 목록 조회
  - [x] `POST /api/v1/geofences` - Geo-fence 생성
  - [x] `GET /api/v1/geofences/:id` - Geo-fence 조회
  - [x] `PUT /api/v1/geofences/:id` - Geo-fence 수정
  - [x] `DELETE /api/v1/geofences/:id` - Geo-fence 삭제
  - [x] `POST /api/v1/check` - 위치 이탈 체크
  - [x] `GET /api/v1/alerts` - 경보 로그 조회
- [x] **이벤트 구독 구현**
  - [x] `location.received` 이벤트 구독 (`src/lib/events/subscriber.ts`)
  - [x] `geofence.exit` 이벤트 발행
- [~] **실시간 경보 시스템**
  - [x] 이탈 감지 시 즉시 알림 (반응시간 ≤ 2초) (이벤트 발행 완료)
  - [ ] 푸시 알림 전송 (구현 필요)
  - [ ] 이메일/SMS 알림 (선택) (구현 필요)
- [x] **위치 오차 처리 (±10m 허용)**
  - [x] 버퍼 거리 및 정확도 고려 로직 구현 완료
- [x] **경보 로그 저장**
  - [x] 경보 로그 저장 함수 구현 (`src/lib/geofencing/db.ts`)
- [x] **문서화**
  - [x] 시스템 개요 문서 (`docs/SYSTEM_OVERVIEW.md`)
  - [x] 테스트 리포트 (`docs/test_report.md`)
  - [x] 발표용 보고서 (`docs/PRESENTATION_REPORT.md`)
  - [x] Gamma 슬라이드 자료 (`docs/GAMMA_SLIDES.md`)

#### 기술 요구사항
- **프레임워크:** Next.js 14+ (App Router)
- **언어:** TypeScript
- **지리 계산:** Turf.js
- **이벤트 버스:** Redis Pub/Sub
- 모바일 푸시 성공률 ≥ 95%
- 경보 이벤트 실시간 전송
- 독립 실행 가능 (포트 3001)

#### 산출물
- ✅ Geo-fencing 엔진 (`src/lib/geofencing/engine.ts`)
- ✅ API 엔드포인트 (GET, POST, PUT, DELETE 모두 구현 완료)
- ✅ 이벤트 구독자 구현 (`src/lib/events/subscriber.ts`)
- ✅ 경보 로그 저장 기능 (`src/lib/geofencing/db.ts`)
- ✅ 독립 실행 가능한 마이크로서비스 (포트 3001)
- ✅ 문서화 완료 (시스템 개요, 테스트 리포트, 발표 자료)
- [ ] Geo-fence 설정 UI (메인 플랫폼에서 구현 필요)

---

### 2.3 긴급 신고 및 구조 요청 시스템 (F5)

**프로젝트:** `carelink-emergency-service` (별도 마이크로서비스)

#### 작업 항목
- [x] **마이크로서비스 프로젝트 설정**
  - [x] Next.js 프로젝트 생성 (`carelink-emergency-service`)
  - [x] 이벤트 버스 연동 (Redis Pub/Sub)
  - [x] 독립 실행 환경 구성 (포트 3002)
- [x] **원클릭 SOS 버튼 구현 (FAB)**
  - [x] 대시보드에 고정 버튼 배치 (`src/components/dashboard/sos-button.tsx`)
  - [x] 클릭 시 즉시 신고 처리 (emergency-service API 연동)
- [x] **긴급 신고 API 구축**
  - [x] `POST /api/v1/reports` - 긴급 신고 생성
  - [x] `GET /api/v1/reports` - 신고 목록 조회
  - [x] `GET /api/v1/reports/:id` - 신고 상세 조회
  - [x] `PUT /api/v1/reports/:id/status` - 신고 상태 업데이트
  - [x] `POST /api/v1/reports/:id/cancel` - 신고 취소
  - [x] 실시간 위치 전송
  - [x] 사용자 ID 및 이벤트 코드 포함
  - [x] JSON 형식 패킷 생성
- [x] **이벤트 구독 구현**
  - [x] `geofence.exit` 이벤트 구독 (`src/lib/events/subscriber.ts`)
  - [x] `ai.prediction` 이벤트 구독 (위험 점수 ≥ 0.8)
  - [x] `emergency.triggered` 이벤트 발행
- [x] **관제센터 API 연동**
  - [x] REST API 통신 (`src/lib/emergency/control-center.ts`)
  - [ ] WebSocket 실시간 통신 (향후 구현)
  - [x] 응답 상태 확인
- [~] **예외 처리**
  - [x] API 실패 시 재시도 로직 (기본 구현 완료)
  - [ ] SMS 대체 전송 (향후 구현)
  - [x] 재시도 로직 (최대 2회)
- [x] **신고 내역 관리**
  - [x] 신고 기록 저장 (Supabase)
  - [x] 상태 추적 (pending/submitted/in_progress/completed/cancelled)
- [x] **문서화**
  - [x] 시스템 개요 문서 (`docs/SYSTEM_OVERVIEW.md`)
  - [x] API 명세서 (`docs/API_SPECIFICATION.md`)
  - [x] 테스트 리포트 (`tests/test_report.md`)
  - [x] 발표용 보고서 (`docs/PRESENTATION_REPORT.md`)
  - [x] Gamma 슬라이드 자료 (`docs/GAMMA_SLIDES.md`)

#### 기술 요구사항
- **프레임워크:** Next.js 14+ (App Router)
- **언어:** TypeScript
- **이벤트 버스:** Redis Pub/Sub
- 전송 지연 ≤ 3초
- 재시도 횟수 ≤ 2회
- 독립 실행 가능 (포트 3002)

#### 산출물
- ✅ 긴급 신고 API (`carelink-emergency-service`)
- ✅ 관제센터 연동 모듈 (`src/lib/emergency/control-center.ts`)
- ✅ 이벤트 구독자 구현 (`src/lib/events/subscriber.ts`)
- ✅ 독립 실행 가능한 마이크로서비스 (포트 3002)
- ✅ 데이터베이스 마이그레이션 (`supabase/migrations/20251115000000_create_emergency_reports.sql`)
- ✅ 문서화 완료 (시스템 개요, API 명세서, 테스트 리포트, 발표 자료)
- ✅ SOS 버튼 컴포넌트 (`carelink/src/components/dashboard/sos-button.tsx`)

---

### 2.4 대시보드 고도화 (F7 - 고급 버전)

**프로젝트:** `carelink-main` (메인 플랫폼)

#### 작업 항목
- [x] **마이크로서비스 통합**
  - [x] AI 서비스 API 연동 (`src/lib/ai/api.ts`)
  - [x] Geo-fencing 서비스 API 연동 (`src/lib/geofencing/alerts-api.ts`)
  - [x] 긴급 신고 서비스 API 연동 (`src/lib/emergency/api.ts`)
  - [ ] 이벤트 버스 구독 (선택사항, 향후 구현)
- [x] **AI 예측 결과 시각화**
  - [x] 위험도 점수 표시 (`src/components/dashboard/ai-prediction-card.tsx`)
  - [x] 이상 패턴 감지 표시
  - [x] 이동 경로 히스토리 (기존 MapView 활용)
- [x] **실시간 알림 시스템 고도화**
  - [x] 알림 우선순위 분류 (`src/components/dashboard/enhanced-alert-panel.tsx`)
  - [x] 알림 필터링 기능 (타입별, 우선순위별)
  - [x] 알림 상세 모달
  - [x] 실시간 업데이트 (10초마다 자동 갱신)
- [x] **통계 대시보드**
  - [x] 일일 이동 패턴 통계 (`src/components/dashboard/statistics-dashboard.tsx`)
  - [x] 경보 발생 빈도 차트
  - [x] 배터리 상태 모니터링
- [x] **이벤트 로그 테이블**
  - [x] 시간순 정렬 (`src/components/dashboard/event-log-table.tsx`)
  - [x] 상태별 필터링
  - [x] 검색 기능
  - [x] 마이크로서비스별 이벤트 표시

#### 디자인 요구사항
- 위험도 색상 시각화 (Danger/Accent 색상 활용)
- 차트 라이브러리 연동 (D3.js 또는 Chart.js)
- 접근성 고려 (색맹 모드 지원)

#### 산출물
- ✅ 마이크로서비스 API 클라이언트 (`src/lib/ai/api.ts`, `src/lib/geofencing/alerts-api.ts`, `src/lib/emergency/api.ts`)
- ✅ AI 예측 결과 카드 (`src/components/dashboard/ai-prediction-card.tsx`)
- ✅ 고급 알림 패널 (`src/components/dashboard/enhanced-alert-panel.tsx`)
- ✅ 통계 대시보드 (`src/components/dashboard/statistics-dashboard.tsx`)
- ✅ 이벤트 로그 테이블 (`src/components/dashboard/event-log-table.tsx`)
- ✅ 고급 대시보드 페이지 (탭 기반 레이아웃)

---

### 2.5 보호자 관리 고도화

#### 작업 항목
- [x] 행동 패턴 기록 기능
  - [x] 일일 활동 로그 입력 (`src/components/caregiver/activity-log-form.tsx`)
  - [x] 행동 패턴 시각화 (`src/components/caregiver/activity-pattern-visualization.tsx`)
  - [x] 활동 로그 API (`src/app/api/activity-logs/route.ts`)
  - [x] 데이터베이스 마이그레이션 (`supabase/migrations/20251115000001_create_activity_logs.sql`)
- [x] 환자 상세 정보 패널 고도화
  - [x] 최근 이동 내역 표시 (`src/components/caregiver/enhanced-patient-detail.tsx`)
  - [x] 이동 경로 지도 표시 (MapView 통합)
  - [ ] 건강 지표 모니터링 (선택, 향후 구현)

#### 산출물
- ✅ 행동 패턴 기록 컴포넌트 (`activity-log-form.tsx`)
- ✅ 행동 패턴 시각화 컴포넌트 (`activity-pattern-visualization.tsx`)
- ✅ 환자 상세 정보 패널 고급 버전 (`enhanced-patient-detail.tsx`)
- ✅ 활동 로그 타입 정의 (`src/lib/activity/types.ts`)
- ✅ 활동 로그 API 클라이언트 (`src/lib/activity/api.ts`)

---

### 2단계 완료 기준
- ✅ AI 서비스 (`carelink-ai-service`) 독립 실행 가능 (포트 8000)
  - ⚠️ 모델 성능 검증 필요 (현재 모든 입력에 동일한 위험 점수 반환)
  - ✅ 문서화 완료 (시스템 개요, 테스트 리포트, 발표 자료, Gamma 슬라이드)
- ✅ Geo-fencing 서비스 (`carelink-geofencing-service`) 독립 실행 가능 (포트 3001)
  - ✅ 모든 CRUD API 구현 완료 (GET, POST, PUT, DELETE)
  - ✅ Next.js 14+ 호환성 개선 (params Promise 타입)
  - ⚠️ 외부 위치 감지 로직 수정 필요
  - ✅ 문서화 완료 (시스템 개요, 테스트 리포트, 발표 자료, Gamma 슬라이드)
- ✅ 긴급 신고 서비스 (`carelink-emergency-service`) 독립 실행 가능 (포트 3002)
  - ✅ API 엔드포인트 구현 완료
  - ✅ 이벤트 구독 구현 완료
  - ✅ 관제센터 연동 구현 완료
  - ✅ SOS 버튼 컴포넌트 구현 완료 (메인 플랫폼)
  - ✅ 문서화 완료 (시스템 개요, API 명세서, 테스트 리포트, 발표 자료, Gamma 슬라이드)
- ✅ 이벤트 기반 통신 (Redis Pub/Sub) 정상 동작
- ✅ 각 서비스 문서화 완료 (시스템 개요, 테스트 리포트, 발표 자료, Gamma 슬라이드)
- [ ] 대시보드에 AI 예측 결과 및 통계 표시 (2.4에서 구현 예정)
- [ ] 실시간 알림 시스템 고도화 (2.4에서 구현 예정)
- [ ] 서비스 간 통합 테스트 완료

**참고:** F3, F4, F5는 별도의 마이크로서비스로 분리되어 개발됩니다. 상세 아키텍처는 `MICROSERVICES_ARCHITECTURE_PLAN.md`를 참조하세요.

---

## 🎨 3단계: 통합 및 고도화

**기간:** 약 3-4개월  
**목표:** 고급 AI 기능 및 커뮤니티 기능 통합, 시스템 최적화

### 3.1 AI 기반 수색 경로 최적화 (OSPE) (F6)

#### 작업 항목
- [ ] OSPE 엔진 개발
  - Dijkstra 알고리즘 구현
  - Reinforcement Learning 기반 경로 학습
  - A* 알고리즘 하이브리드 적용
- [ ] 지형 데이터 수집
  - GIS API 연동
  - 도로망 데이터 수집
  - CCTV 위치 정보 수집 (가능한 경우)
- [ ] 수색 경로 계산 API
  - 실종 위치 입력
  - 최단 수색 경로 계산
  - 예상 탐색 시간 산출
- [ ] 지도 시각화
  - 계산된 경로 지도 표시
  - 경로별 예상 시간 표시
- [ ] 예외 처리
  - GIS API 오류 시 캐시 데이터 사용
  - 계산 실패 시 기본 경로 제공

#### 기술 요구사항
- 계산 시간 ≤ 5초
- 거리 오차 ≤ 3%

#### 산출물
- OSPE 엔진
- 수색 경로 계산 API
- 경로 시각화 컴포넌트

---

### 3.2 맞춤형 관리 조언 시스템 (MAE) (F9)

#### 작업 항목
- [ ] MAE 모델 개발
  - Reinforcement Learning 기반
  - 개별 생활 패턴 학습
  - Explainable AI 적용
- [ ] 조언 템플릿 시스템
  - 상황별 조언 템플릿 작성
  - 개인 맞춤형 조언 생성
- [ ] 조언 제공 API
  - 보호자 행동 로그 분석
  - 환자 상태 데이터 분석
  - 조언 카드 생성
- [ ] 조언 표시 UI
  - 보호자 관리 페이지에 조언 패널 추가
  - 일일 조언 카드 표시
  - 조언 히스토리 관리

#### 기술 요구사항
- 응답 지연 ≤ 2초
- 콘텐츠 주기 1일 1회 갱신
- 데이터 부족 시 일반형 조언 제공

#### 산출물
- MAE 모델
- 조언 제공 API
- 조언 패널 컴포넌트

---

### 3.3 지역사회 협력 네트워크 (F8)

#### 작업 항목
- [ ] 커뮤니티 페이지 (`/community`)
- [ ] 게시글 시스템
  - 실종 알림 게시글 작성
  - 제보 게시글 작성
  - 게시글 목록 표시 (카드형)
  - 게시글 상세 보기
- [ ] 익명화 처리 시스템
  - 개인 식별 정보 제거
  - 위치 정보 익명화 (±15m 정밀도)
- [ ] 제보 기능
  - 위치 기반 제보 작성
  - 사진 업로드 (선택)
  - 제보 데이터 검증
- [ ] 스팸 필터링
  - 악성 제보 자동 감지
  - 스팸 필터링 알고리즘
- [ ] 댓글 시스템
  - 댓글 작성/수정/삭제
  - 댓글 인터랙션

#### 기술 요구사항
- 익명화 처리 완료
- 위치 정밀도 ±15m
- 제보 데이터 검증 후 관제센터 전송

#### 산출물
- 커뮤니티 페이지
- 게시글 시스템
- 제보 기능
- 댓글 시스템

---

### 3.4 시스템 통합 및 최적화

#### 작업 항목
- [ ] 전체 시스템 통합 테스트
  - 엔드투엔드 테스트
  - 성능 테스트
  - 보안 테스트
- [ ] 성능 최적화
  - 데이터베이스 쿼리 최적화
  - API 응답 시간 개선
  - 프론트엔드 번들 크기 최적화
- [ ] 접근성 개선
  - WCAG 2.1 AA 준수 확인
  - 색맹 모드 테스트
  - 키보드 네비게이션 테스트
- [ ] 보안 강화
  - 취약점 스캔
  - 보안 감사
  - 개인정보 보호 검증
- [ ] 모니터링 및 로깅
  - 시스템 모니터링 대시보드
  - 에러 로깅 시스템
  - 성능 메트릭 수집

#### 기술 요구사항
- 시스템 가용성 99.5% 이상
- 평균 응답 시간 1.5초 이내
- UI 지연 ≤ 0.5초

#### 산출물
- 통합 테스트 리포트
- 성능 최적화 리포트
- 보안 감사 리포트

---

### 3.5 고객센터 및 문서화

#### 작업 항목
- [ ] 고객센터 페이지 (`/support`)
- [ ] FAQ 시스템
  - 자주 묻는 질문 목록
  - 아코디언형 UI
  - 검색 기능
- [ ] 문의하기 기능
  - 문의 폼 작성
  - 문의 내역 관리
- [ ] 이용 가이드
  - 서비스 사용 가이드
  - 튜토리얼 페이지
- [ ] API 문서화
  - Swagger/OpenAPI 문서
  - API 사용 예제

#### 산출물
- 고객센터 페이지
- FAQ 컴포넌트
- 문의하기 폼
- 이용 가이드 페이지

---

### 3단계 완료 기준
- ✅ OSPE 엔진 정상 동작 (계산 시간 ≤ 5초)
- ✅ MAE 시스템 정상 동작 (응답 지연 ≤ 2초)
- ✅ 커뮤니티 기능 완성 및 익명화 처리 완료
- ✅ 전체 시스템 통합 테스트 완료
- ✅ 성능 및 보안 요구사항 충족
- ✅ 접근성 WCAG 2.1 AA 준수

---

## 📊 전체 일정 요약

| 단계 | 기간 | 주요 목표 | 핵심 기능 |
|------|------|----------|----------|
| **1단계** | 3-4개월 | 기초 인프라 구축 | 인증, 기본 대시보드, 위치 수집 |
| **2단계** | 4-5개월 | AI 기능 추가 | AI 분석, Geo-fencing, 긴급 신고 |
| **3단계** | 3-4개월 | 통합 및 고도화 | OSPE, MAE, 커뮤니티 |
| **총 기간** | **10-13개월** | **전체 플랫폼 완성** | **9개 핵심 기능 (F1-F9)** |

---

## 🔒 보안 및 개인정보 보호 요구사항

### 기술적 조치
- 모든 데이터 AES-256 암호화
- TLS 1.3 통신 프로토콜
- OAuth2.0 + JWT 인증
- RBAC 접근 제어

### 관리적 조치
- 모든 행위 로그 6개월 이상 보관
- 개인정보 최소 수집 원칙
- 식별정보 비식별 처리
- 정기 보안 감사

---

## 📈 성공 지표 (KPI)

| 지표 | 목표치 | 측정 방법 |
|------|--------|----------|
| **실종 예방률** | 85% | Geo-fence 이탈 사전 탐지율 |
| **AI 모델 정확도** | ≥ 93% | 테스트 데이터셋 평가 |
| **시스템 가용성** | 99.5% 이상 | 모니터링 시스템 측정 |
| **평균 응답 시간** | ≤ 1.5초 | API 응답 시간 측정 |
| **사용자 만족도** | 4.5/5 이상 | 보호자 설문평가 |

---

## 🛠️ 개발 환경 및 도구

### 필수 도구
- **버전 관리:** Git, GitHub/GitLab
- **이슈 관리:** GitHub Issues 또는 Jira
- **CI/CD:** GitHub Actions 또는 Jenkins
- **문서화:** Swagger, Markdown
- **테스트:** Jest, React Testing Library, pytest

### 개발 규칙
- 모든 컴포넌트는 `use client` 지시어 사용
- TypeScript 타입 안정성 유지
- ESLint 규칙 준수
- 코드 리뷰 필수

---

## 📝 참고 사항

### 마이크로서비스 아키텍처
- F3, F4, F5는 별도의 마이크로서비스로 분리되어 개발됩니다
- 각 서비스는 독립적으로 개발, 테스트, 배포 가능합니다
- 서비스 간 통신은 이벤트 기반(Redis Pub/Sub) 또는 HTTP API를 사용합니다
- 상세 아키텍처는 `MICROSERVICES_ARCHITECTURE_PLAN.md`를 참조하세요

### 우선순위 조정
- 프로젝트 진행 상황에 따라 단계별 우선순위 조정 가능
- 사용자 피드백 반영을 위한 유연한 일정 관리
- 마이크로서비스 분리로 인해 병렬 개발 가능

### 리스크 관리
- AI 모델 성능 미달 시 추가 학습 데이터 수집
- 외부 API 연동 실패 시 대체 방안 준비
- 스케일링 이슈 대비 인프라 계획 수립
- 마이크로서비스 간 통신 장애 대비 (재시도, DLQ 등)
- 이벤트 버스(Redis) 장애 대비 방안

---

## ✅ 체크리스트

각 단계별 작업 항목은 위의 `[ ]` 체크박스로 관리하며, 완료 시 `[x]`로 표시합니다.

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

