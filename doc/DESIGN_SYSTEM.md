# CareLink 디자인 시스템

이 문서는 CareLink 애플리케이션의 디자인 시스템 가이드라인을 정의합니다.

## 목차

1. [버튼 스타일 가이드](#버튼-스타일-가이드)
2. [아이콘 사용 가이드](#아이콘-사용-가이드)
3. [색상 시스템](#색상-시스템)

---

## 버튼 스타일 가이드

### 버튼 크기

#### Small (sm)
- **용도**: 보조 액션, 필터, 검색 등
- **높이**: 36px (모바일: 44px)
- **예시**: 필터, 검색, 취소, 닫기

```tsx
<Button size="sm">필터</Button>
```

#### Medium (default)
- **용도**: 일반적인 액션 버튼
- **높이**: 40px (모바일: 44px)
- **예시**: 저장, 수정, 확인, 다음

```tsx
<Button>저장</Button>
```

#### Large (lg)
- **용도**: 주요 액션 버튼 (CTA)
- **높이**: 44px (모바일: 48px)
- **예시**: 등록, 시작하기, 완료, 제출

```tsx
<Button size="lg">등록</Button>
```

#### Icon
- **용도**: 아이콘만 있는 버튼
- **크기**: 40x40px (모바일: 44x44px)
- **예시**: 삭제, 편집, 새로고침, 메뉴

```tsx
<Button size="icon">
  <Trash2 className="h-4 w-4" />
</Button>
```

### 버튼 Variant

#### default (Primary)
- **용도**: 주요 액션, 긍정적인 액션
- **예시**: 등록, 저장, 확인, 시작하기

```tsx
<Button variant="default">저장</Button>
```

#### destructive
- **용도**: 위험한 액션, 삭제 등
- **예시**: 삭제, 취소, 로그아웃

```tsx
<Button variant="destructive">삭제</Button>
```

#### outline
- **용도**: 보조 액션, 취소 등
- **예시**: 취소, 뒤로가기, 닫기

```tsx
<Button variant="outline">취소</Button>
```

#### secondary
- **용도**: 중립적인 액션
- **예시**: 필터, 정렬, 옵션

```tsx
<Button variant="secondary">필터</Button>
```

#### ghost
- **용도**: 부가 기능, 아이콘 버튼
- **예시**: 메뉴, 알림, 프로필

```tsx
<Button variant="ghost">
  <Menu className="h-4 w-4" />
</Button>
```

### 주요 액션 버튼 배치

#### 페이지 상단 오른쪽
- **용도**: 목록 페이지의 "추가" 버튼
- **예시**: 환자 추가, 기기 추가, 알림 추가

```tsx
<div className="flex justify-end">
  <Button size="lg">추가</Button>
</div>
```

#### 폼 하단 오른쪽
- **용도**: 폼의 제출 버튼
- **예시**: 저장, 등록, 수정

```tsx
<DialogFooter>
  <Button variant="outline">취소</Button>
  <Button>저장</Button>
</DialogFooter>
```

#### 고정 하단 (FAB)
- **용도**: 긴급 액션, SOS 버튼 등
- **예시**: SOS, 긴급 신고

```tsx
<Button 
  size="lg" 
  className="fixed bottom-20 right-6 z-50 shadow-lg"
>
  SOS
</Button>
```

---

## 아이콘 사용 가이드

### 표준 아이콘 정의

표준 아이콘은 `@/lib/design-system/icon-constants`에서 정의됩니다.

#### 네비게이션 아이콘
- `STANDARD_ICONS.navigation.dashboard` - 대시보드
- `STANDARD_ICONS.navigation.patients` - 환자 관리
- `STANDARD_ICONS.navigation.settings` - 설정
- `STANDARD_ICONS.navigation.support` - 고객센터
- `STANDARD_ICONS.navigation.community` - 커뮤니티
- `STANDARD_ICONS.navigation.device` - 디바이스
- `STANDARD_ICONS.navigation.trackingTest` - 트래킹 테스트

#### 액션 아이콘
- `STANDARD_ICONS.action.add` - 추가
- `STANDARD_ICONS.action.edit` - 편집
- `STANDARD_ICONS.action.delete` - 삭제
- `STANDARD_ICONS.action.save` - 저장
- `STANDARD_ICONS.action.search` - 검색
- `STANDARD_ICONS.action.filter` - 필터
- `STANDARD_ICONS.action.refresh` - 새로고침

#### 상태 아이콘
- `STANDARD_ICONS.status.success` - 성공
- `STANDARD_ICONS.status.error` - 오류
- `STANDARD_ICONS.status.warning` - 경고
- `STANDARD_ICONS.status.info` - 정보

### 아이콘 크기

```tsx
import { getIconSize, STANDARD_ICONS } from '@/lib/design-system/icon-constants';

// 크기 상수 사용
const AddIcon = STANDARD_ICONS.action.add;
<AddIcon className={getIconSize('sm')} /> // h-4 w-4
<AddIcon className={getIconSize('md')} /> // h-5 w-5
<AddIcon className={getIconSize('lg')} /> // h-6 w-6
```

### 아이콘 사용 예시

```tsx
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';

// 올바른 사용
<Button>
  <STANDARD_ICONS.action.add className={getIconSize('sm') + ' mr-2'} />
  추가
</Button>

// 잘못된 사용 (직접 아이콘 import)
import { Plus } from 'lucide-react';
<Button>
  <Plus className="h-4 w-4 mr-2" />
  추가
</Button>
```

---

## 색상 시스템

### 상태별 표준 색상

표준 색상은 `@/lib/design-system/color-constants`에서 정의됩니다.

#### 성공 (Success)
- **용도**: 성공적인 작업, 정상 상태
- **색상**: 초록색 (green-500)
- **사용 예시**: 저장 완료, 배터리 정상 (50% 이상)

```tsx
import { getStatusColor } from '@/lib/design-system/color-constants';

<div className={getStatusColor('success', 'text')}>
  성공
</div>
```

#### 경고 (Warning)
- **용도**: 주의가 필요한 상태
- **색상**: 노란색 (yellow-500)
- **사용 예시**: 배터리 부족 (20-50%), 중간 우선순위 알림

```tsx
<div className={getStatusColor('warning', 'text')}>
  경고
</div>
```

#### 오류 (Error)
- **용도**: 오류, 위험한 상태
- **색상**: 빨간색 (red-500)
- **사용 예시**: 삭제, 배터리 교체 필요 (20% 미만), 위험 알림

```tsx
<div className={getStatusColor('error', 'text')}>
  오류
</div>
```

#### 정보 (Info)
- **용도**: 정보성 메시지
- **색상**: 파란색 (blue-500)
- **사용 예시**: 안내 메시지, 낮은 우선순위 알림

```tsx
<div className={getStatusColor('info', 'text')}>
  정보
</div>
```

### 우선순위별 색상

```tsx
import { getPriorityColor } from '@/lib/design-system/color-constants';

// 위험
<div className={getPriorityColor('critical', 'text')}>위험</div>

// 높음
<div className={getPriorityColor('high', 'text')}>높음</div>

// 중간
<div className={getPriorityColor('medium', 'text')}>중간</div>

// 낮음
<div className={getPriorityColor('low', 'text')}>낮음</div>
```

### 배터리 상태 색상

```tsx
import { getBatteryColor } from '@/lib/design-system/color-constants';

// 배터리 레벨에 따른 색상
<div className={getBatteryColor(75)}>75%</div> // 초록색
<div className={getBatteryColor(30)}>30%</div> // 노란색
<div className={getBatteryColor(15)}>15%</div> // 빨간색
```

---

## 사용 가이드라인

### 일관성 유지

1. **같은 기능에는 같은 아이콘 사용**
   - 추가 기능은 항상 `STANDARD_ICONS.action.add` 사용
   - 삭제 기능은 항상 `STANDARD_ICONS.action.delete` 사용

2. **상태별 색상 일관성**
   - 성공은 항상 초록색
   - 경고는 항상 노란색
   - 오류는 항상 빨간색

3. **버튼 크기 일관성**
   - 주요 액션은 `lg` 크기
   - 보조 액션은 `sm` 또는 `default` 크기

### 접근성 고려

- 모든 아이콘 버튼에 `aria-label` 제공
- 색상만으로 정보를 전달하지 않고 텍스트나 아이콘 함께 사용
- 충분한 색상 대비 비율 유지 (WCAG 4.5:1 이상)

---

## 참고 자료

- [버튼 컴포넌트](../../src/components/ui/button.tsx)
- [아이콘 상수](../../src/lib/design-system/icon-constants.ts)
- [색상 상수](../../src/lib/design-system/color-constants.ts)
- [버튼 가이드라인](../../src/lib/design-system/button-guidelines.ts)

