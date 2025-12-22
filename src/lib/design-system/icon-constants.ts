/**
 * 아이콘 사용 가이드라인 및 표준 아이콘 정의
 * 
 * 이 파일은 CareLink 애플리케이션에서 사용하는 표준 아이콘을 정의합니다.
 * 같은 기능에는 항상 같은 아이콘을 사용하여 일관성을 유지합니다.
 */

import {
  // 네비게이션
  LayoutDashboard,
  Users,
  Settings,
  HelpCircle,
  MessageSquare,
  Radio,
  TestTube,
  Shield,
  
  // 액션
  Plus,
  Edit,
  Trash2,
  Save,
  Cancel,
  Check,
  X,
  Search,
  Filter,
  RefreshCw,
  Download,
  Upload,
  Share,
  
  // 상태
  CheckCircle,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Info,
  Clock,
  Battery,
  Signal,
  
  // 위치
  MapPin,
  Navigation,
  Gauge,
  
  // 미디어
  Play,
  Pause,
  Square,
  Stop,
  
  // 기타
  Menu,
  Bell,
  User,
  LogOut,
  ChevronRight,
  Sparkles,
  Calendar,
  TrendingUp,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';

/**
 * 아이콘 크기 상수
 */
export const ICON_SIZES = {
  xs: 'h-3 w-3',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-8 w-8',
} as const;

/**
 * 표준 아이콘 정의
 * 기능별로 표준 아이콘을 정의하여 일관성 유지
 */
export const STANDARD_ICONS = {
  // 네비게이션
  navigation: {
    dashboard: LayoutDashboard,
    patients: Users,
    settings: Settings,
    support: HelpCircle,
    community: MessageSquare,
    device: Radio,
    trackingTest: TestTube,
    security: Shield,
  },
  
  // 액션
  action: {
    add: Plus,
    edit: Edit,
    delete: Trash2,
    save: Save,
    cancel: X,
    confirm: Check,
    search: Search,
    filter: Filter,
    refresh: RefreshCw,
    download: Download,
    upload: Upload,
    share: Share,
  },
  
  // 상태
  status: {
    success: CheckCircle2,
    error: XCircle,
    warning: AlertCircle,
    info: Info,
    pending: Clock,
  },
  
  // 디바이스
  device: {
    battery: Battery,
    signal: Signal,
    location: MapPin,
    navigation: Navigation,
    gauge: Gauge,
  },
  
  // 미디어 컨트롤
  media: {
    play: Play,
    pause: Pause,
    stop: Square,
  },
  
  // UI 요소
  ui: {
    menu: Menu,
    bell: Bell,
    user: User,
    logout: LogOut,
    chevronRight: ChevronRight,
    sparkles: Sparkles,
    calendar: Calendar,
    trending: TrendingUp,
    alert: AlertTriangle,
    lock: Lock,
    eye: Eye,
    eyeOff: EyeOff,
  },
} as const;

/**
 * 아이콘 크기 타입
 */
export type IconSize = keyof typeof ICON_SIZES;

/**
 * 아이콘 크기 클래스 가져오기
 */
export function getIconSize(size: IconSize = 'md'): string {
  return ICON_SIZES[size];
}

