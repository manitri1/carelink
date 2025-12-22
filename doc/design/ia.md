# 🧭 정보 구조서 (IA: Information Architecture)

**프로젝트명:** AI 기반 치매 실종 예방·구조 플랫폼
**작성일:** 2025년 11월
**작성자:** 제품 기획팀 / UX전략파트

---

## 1. 사이트맵 (Site Map)

```
홈
├── 로그인 / 회원가입
├── 대시보드
│   ├── 실시간 위치 모니터링
│   ├── Geo-fencing 경고 관리
│   ├── AI 예측 분석 리포트
│   └── 긴급 알림 내역
├── 보호자 관리
│   ├── 환자 등록 / 수정
│   ├── 행동 패턴 기록
│   └── 맞춤형 조언 (MAE)
├── 커뮤니티
│   ├── 지역 공조 네트워크
│   ├── 익명 제보 / 알림 공유
│   └── 안전 캠페인
├── 설정
│   ├── 계정 설정
│   ├── 알림 설정
│   ├── 기기 연동 (스마트 태그)
│   └── 개인정보 보호 정책
└── 고객센터
    ├── 자주 묻는 질문 (FAQ)
    ├── 문의하기
    └── 이용 가이드
```

---

## 2. 사용자 흐름 (User Flow)

### 주요 사용자: 보호자

1. **로그인** →
2. **대시보드 진입** →
3. **환자 상태 확인 (위치/패턴)** →
4. **Geo-fence 설정 또는 알림 확인** →
5. **이상 징후 발생 시 긴급 신고 (1-Click)** →
6. **관제센터 연동 → 실시간 수색 진행**

### 주요 사용자: 관제센터(지자체/경찰)

1. **관제 로그인** →
2. **지역 내 치매환자 모니터링** →
3. **AI 경고 수신 시 수색 경로 자동 생성 (OSPE)** →
4. **현장 대응 인력 배분 / 커뮤니티 연계**

---

## 3. 내비게이션 구조 (Navigation Structure)

| 구분               | 구성 요소                        | 설명                |
| ---------------- | ---------------------------- | ----------------- |
| **Topbar**       | 로고 / 서비스명 / 사용자 프로필 / 알림 아이콘 | 글로벌 내비게이션 및 알림 확인 |
| **Sidebar**      | 대시보드, 보호자 관리, 커뮤니티, 설정, 고객센터 | 주기능 접근 영역         |
| **Footer (선택적)** | 저작권, 이용약관, 개인정보처리방침 링크       | 접근성 및 법적 정보 제공    |

---

## 4. 페이지 계층 (Page Hierarchy)

| 계층      | 페이지           | 설명                        |
| ------- | ------------- | ------------------------- |
| Level 1 | 대시보드          | 실시간 위치, Geo-fence, 위험도 표시 |
| Level 2 | 환자 관리         | 환자별 위치/이동 패턴 관리           |
| Level 3 | 행동 분석 상세      | AI 예측, 배회 확률 그래프          |
| Level 4 | 경보 내역 / 신고 기록 | 시간순 정렬, 상태별 필터링           |

---

## 5. 콘텐츠 구성 (Content Organization)

| 콘텐츠 유형  | 주요 콘텐츠            | 표시 위치               |
| ------- | ----------------- | ------------------- |
| 실시간 데이터 | 위치, 배회 경로, 알림 로그  | 대시보드 메인 카드형         |
| 분석 결과   | 위험도 점수, 이동 패턴 리포트 | 분석 탭 내 차트형          |
| 커뮤니티    | 지역 제보, 실종 정보      | 게시판 목록 / 댓글형        |
| 도움말     | FAQ, 가이드          | 고객센터 페이지 내 아코디언형 UI |

---

## 6. 인터랙션 패턴 (Interaction Patterns)

| 유형          | 패턴              | 설명                      |
| ----------- | --------------- | ----------------------- |
| **데이터 시각화** | 지도 + 히트맵        | 이동 패턴 및 위치 히스토리 표시      |
| **AI 알림**   | 푸시 / 이메일 / SMS  | Geo-fence 이탈 또는 위험 예측 시 |
| **원클릭 신고**  | 고정 버튼 (FAB)     | 즉시 신고 + 관제 연동           |
| **모달창**     | 세부 분석 결과, 기기 상태 | 사용 중 이탈 없이 상세 정보 표시     |
| **필터링**     | 날짜, 위치, 상태별 필터  | 경보 내역 및 분석 로그 탐색 용이     |

---

## 7. URL 구조 (URL Structure)

| 구분     | URL 예시              | 설명             |
| ------ | ------------------- | -------------- |
| 홈      | `/`                 | 서비스 소개         |
| 로그인    | `/auth/login`       | 인증 및 접근 제어     |
| 대시보드   | `/dashboard`        | 실시간 모니터링 중심    |
| 보호자 관리 | `/caregiver/manage` | 환자 등록 및 관리     |
| AI 분석  | `/analysis/report`  | AI 기반 예측 및 리포트 |
| 커뮤니티   | `/community`        | 지역 공조 및 알림 공유  |
| 설정     | `/settings`         | 사용자 환경 설정      |
| 고객센터   | `/support`          | 문의, FAQ, 정책 관련 |

> **SEO 고려:**
>
> * URL은 의미 있는 slug로 구성
> * Open Graph meta 태그 적용
> * 제목 태그와 설명(meta description) 자동 생성

---

## 8. 컴포넌트 계층 (Component Hierarchy)

```
App
├── Layout
│   ├── Topbar
│   ├── Sidebar
│   └── Footer
├── Pages
│   ├── Dashboard
│   │   ├── MapView
│   │   ├── AlertPanel
│   │   └── StatsCard
│   ├── Caregiver
│   │   ├── PatientList
│   │   ├── PatientDetail
│   │   └── AdvicePanel
│   ├── Analysis
│   │   ├── ChartPanel
│   │   └── ReportCard
│   ├── Community
│   │   ├── PostList
│   │   ├── PostDetail
│   │   └── CommentSection
│   ├── Settings
│   │   ├── Account
│   │   ├── Notification
│   │   └── DeviceLink
│   └── Support
│       ├── FAQ
│       └── ContactForm
└── Shared Components
    ├── Button, Modal, Input, Table, Chart
    └── NotificationBadge, Loader
```

---

## 📱 반응형 디자인 고려 (Responsive Design Considerations)

| 디바이스                   | 핵심 UX 전략                       |
| ---------------------- | ------------------------------ |
| **모바일**                | Sidebar → 햄버거 메뉴, 지도뷰 우선, 큰 버튼 |
| **태블릿**                | 2-Column 구조 (지도 + 정보 패널)       |
| **데스크톱**               | 고정 Sidebar + 실시간 차트 및 지도 동시 표시 |
| **접근성(Accessibility)** | 색맹 대응 팔레트, 폰트 리사이즈, 음성 알림 옵션   |

---

## 🔍 참고 및 설계 근거 (References)

* [W3C Web Accessibility Guidelines (WCAG 2.2)](https://www.w3.org/TR/WCAG22/)
* [Google Material Design Navigation Patterns](https://m3.material.io/)
* [NIA 디지털 포용 표준지침(2024)]
* [Nielsen Norman Group UX Best Practices (2024)]

