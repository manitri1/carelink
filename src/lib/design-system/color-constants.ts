/**
 * 색상 시스템 상수
 * 
 * 상태별 표준 색상을 정의하여 일관성 유지
 * WCAG 대비 기준을 만족하는 색상 사용
 */

/**
 * 상태별 표준 색상
 * Tailwind CSS 클래스 이름으로 정의
 */
export const STATUS_COLORS = {
  // 성공 상태
  success: {
    bg: 'bg-green-500',
    text: 'text-green-600 dark:text-green-400',
    border: 'border-green-500',
    hover: 'hover:bg-green-600',
    light: 'bg-green-50 dark:bg-green-950',
    icon: 'text-green-600 dark:text-green-400',
  },
  
  // 경고 상태
  warning: {
    bg: 'bg-yellow-500',
    text: 'text-yellow-600 dark:text-yellow-400',
    border: 'border-yellow-500',
    hover: 'hover:bg-yellow-600',
    light: 'bg-yellow-50 dark:bg-yellow-950',
    icon: 'text-yellow-600 dark:text-yellow-400',
  },
  
  // 오류 상태
  error: {
    bg: 'bg-red-500',
    text: 'text-red-600 dark:text-red-400',
    border: 'border-red-500',
    hover: 'hover:bg-red-600',
    light: 'bg-red-50 dark:bg-red-950',
    icon: 'text-red-600 dark:text-red-400',
  },
  
  // 정보 상태
  info: {
    bg: 'bg-blue-500',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500',
    hover: 'hover:bg-blue-600',
    light: 'bg-blue-50 dark:bg-blue-950',
    icon: 'text-blue-600 dark:text-blue-400',
  },
  
  // 중립 상태
  neutral: {
    bg: 'bg-gray-500',
    text: 'text-gray-600 dark:text-gray-400',
    border: 'border-gray-500',
    hover: 'hover:bg-gray-600',
    light: 'bg-gray-50 dark:bg-gray-950',
    icon: 'text-gray-600 dark:text-gray-400',
  },
} as const;

/**
 * 우선순위별 색상
 */
export const PRIORITY_COLORS = {
  critical: STATUS_COLORS.error,
  high: STATUS_COLORS.warning,
  medium: STATUS_COLORS.info,
  low: STATUS_COLORS.neutral,
} as const;

/**
 * 배터리 상태별 색상
 */
export const BATTERY_COLORS = {
  high: STATUS_COLORS.success, // 50% 이상
  medium: STATUS_COLORS.warning, // 20-50%
  low: STATUS_COLORS.error, // 20% 미만
} as const;

/**
 * 상태 타입
 */
export type StatusType = keyof typeof STATUS_COLORS;
export type PriorityType = keyof typeof PRIORITY_COLORS;

/**
 * 상태에 따른 색상 클래스 가져오기
 */
export function getStatusColor(status: StatusType, type: 'bg' | 'text' | 'border' | 'hover' | 'light' | 'icon' = 'text'): string {
  return STATUS_COLORS[status][type];
}

/**
 * 우선순위에 따른 색상 클래스 가져오기
 */
export function getPriorityColor(priority: PriorityType, type: 'bg' | 'text' | 'border' | 'hover' | 'light' | 'icon' = 'text'): string {
  return PRIORITY_COLORS[priority][type];
}

/**
 * 배터리 레벨에 따른 색상 클래스 가져오기
 */
export function getBatteryColor(level: number): string {
  if (level > 50) return BATTERY_COLORS.high.text;
  if (level > 20) return BATTERY_COLORS.medium.text;
  return BATTERY_COLORS.low.text;
}

