/**
 * 버튼 사용 가이드라인
 * 
 * CareLink 애플리케이션에서 버튼을 일관되게 사용하기 위한 가이드라인
 */

/**
 * 버튼 크기 가이드라인
 */
export const BUTTON_SIZE_GUIDE = {
  /**
   * Small (sm)
   * - 보조 액션, 필터, 검색 등
   * - 높이: 36px (모바일: 44px)
   */
  sm: {
    useCase: '보조 액션, 필터, 검색 버튼',
    examples: ['필터', '검색', '취소', '닫기'],
  },
  
  /**
   * Medium (default)
   * - 일반적인 액션 버튼
   * - 높이: 40px (모바일: 44px)
   */
  default: {
    useCase: '일반적인 액션 버튼',
    examples: ['저장', '수정', '확인', '다음'],
  },
  
  /**
   * Large (lg)
   * - 주요 액션 버튼 (CTA)
   * - 높이: 44px (모바일: 48px)
   */
  lg: {
    useCase: '주요 액션 버튼 (CTA)',
    examples: ['등록', '시작하기', '완료', '제출'],
  },
  
  /**
   * Icon
   * - 아이콘만 있는 버튼
   * - 크기: 40x40px (모바일: 44x44px)
   */
  icon: {
    useCase: '아이콘만 있는 버튼',
    examples: ['삭제', '편집', '새로고침', '메뉴'],
  },
} as const;

/**
 * 버튼 variant 가이드라인
 */
export const BUTTON_VARIANT_GUIDE = {
  /**
   * default (Primary)
   * - 주요 액션, 긍정적인 액션
   */
  default: {
    useCase: '주요 액션, 긍정적인 액션',
    examples: ['등록', '저장', '확인', '시작하기'],
  },
  
  /**
   * destructive
   * - 위험한 액션, 삭제 등
   */
  destructive: {
    useCase: '위험한 액션, 삭제',
    examples: ['삭제', '취소', '로그아웃'],
  },
  
  /**
   * outline
   * - 보조 액션, 취소 등
   */
  outline: {
    useCase: '보조 액션, 취소',
    examples: ['취소', '뒤로가기', '닫기'],
  },
  
  /**
   * secondary
   * - 중립적인 액션
   */
  secondary: {
    useCase: '중립적인 액션',
    examples: ['필터', '정렬', '옵션'],
  },
  
  /**
   * ghost
   * - 부가 기능, 아이콘 버튼
   */
  ghost: {
    useCase: '부가 기능, 아이콘 버튼',
    examples: ['메뉴', '알림', '프로필'],
  },
  
  /**
   * link
   * - 링크처럼 보이는 버튼
   */
  link: {
    useCase: '링크처럼 보이는 버튼',
    examples: ['더보기', '자세히', '이동'],
  },
} as const;

/**
 * 주요 액션 버튼 배치 가이드라인
 */
export const PRIMARY_ACTION_PLACEMENT = {
  /**
   * 페이지 상단 오른쪽
   * - 목록 페이지의 "추가" 버튼
   */
  topRight: {
    useCase: '목록 페이지의 추가 버튼',
    examples: ['환자 추가', '기기 추가', '알림 추가'],
  },
  
  /**
   * 폼 하단 오른쪽
   * - 폼의 제출 버튼
   */
  formBottomRight: {
    useCase: '폼의 제출 버튼',
    examples: ['저장', '등록', '수정'],
  },
  
  /**
   * 고정 하단 (FAB)
   * - 긴급 액션, SOS 버튼 등
   */
  fixedBottom: {
    useCase: '긴급 액션, SOS 버튼',
    examples: ['SOS', '긴급 신고'],
  },
  
  /**
   * 모달/다이얼로그 하단 오른쪽
   * - 모달의 확인 버튼
   */
  modalBottomRight: {
    useCase: '모달의 확인 버튼',
    examples: ['확인', '저장', '삭제'],
  },
} as const;

