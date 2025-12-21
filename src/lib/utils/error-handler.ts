/**
 * 오류 메시지를 사용자 친화적인 메시지로 변환하는 유틸리티
 */

export interface UserFriendlyError {
  message: string;
  solution?: string;
  canRetry: boolean;
  errorType: 'network' | 'auth' | 'validation' | 'server' | 'unknown';
}

/**
 * 기술적인 오류 메시지를 사용자 친화적인 메시지로 변환
 */
export function toUserFriendlyError(error: unknown): UserFriendlyError {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const lowerMessage = errorMessage.toLowerCase();

  // 네트워크 오류
  if (
    lowerMessage.includes('failed to fetch') ||
    lowerMessage.includes('network error') ||
    lowerMessage.includes('connection refused') ||
    lowerMessage.includes('err_connection_refused') ||
    lowerMessage.includes('network request failed')
  ) {
    return {
      message: '네트워크 연결에 실패했습니다',
      solution: '인터넷 연결을 확인하고 다시 시도해주세요.',
      canRetry: true,
      errorType: 'network',
    };
  }

  // 인증 오류
  if (
    lowerMessage.includes('unauthorized') ||
    lowerMessage.includes('token') ||
    lowerMessage.includes('authentication') ||
    lowerMessage.includes('인증')
  ) {
    return {
      message: '로그인이 필요합니다',
      solution: '다시 로그인해주세요.',
      canRetry: false,
      errorType: 'auth',
    };
  }

  // 검증 오류
  if (
    lowerMessage.includes('validation') ||
    lowerMessage.includes('invalid') ||
    lowerMessage.includes('required') ||
    lowerMessage.includes('필수')
  ) {
    return {
      message: '입력 정보를 확인해주세요',
      solution: '모든 필수 항목이 올바르게 입력되었는지 확인해주세요.',
      canRetry: false,
      errorType: 'validation',
    };
  }

  // 서버 오류
  if (
    lowerMessage.includes('internal server error') ||
    lowerMessage.includes('500') ||
    lowerMessage.includes('server error')
  ) {
    return {
      message: '서버에 일시적인 문제가 발생했습니다',
      solution: '잠시 후 다시 시도해주세요. 문제가 계속되면 고객센터로 문의해주세요.',
      canRetry: true,
      errorType: 'server',
    };
  }

  // 404 오류
  if (lowerMessage.includes('not found') || lowerMessage.includes('404')) {
    return {
      message: '요청한 정보를 찾을 수 없습니다',
      solution: '페이지를 새로고침하거나 이전 페이지로 돌아가주세요.',
      canRetry: true,
      errorType: 'server',
    };
  }

  // 409 충돌 오류 (기기 ID 중복 등)
  if (
    lowerMessage.includes('conflict') || 
    lowerMessage.includes('409') || 
    lowerMessage.includes('중복') ||
    lowerMessage.includes('이미 다른 환자에게 등록되어 있습니다')
  ) {
    // 기기 ID 중복에 대한 특별한 메시지
    if (lowerMessage.includes('기기 id') || lowerMessage.includes('device')) {
      return {
        message: '이미 등록된 기기 ID입니다',
        solution: '다른 기기 ID를 사용하거나 기존 기기를 확인해주세요. 시뮬레이션 모드에서는 자동으로 새 ID가 생성됩니다.',
        canRetry: true,
        errorType: 'validation',
      };
    }
    
    return {
      message: '이미 등록된 정보입니다',
      solution: '다른 정보를 사용하거나 기존 정보를 확인해주세요.',
      canRetry: false,
      errorType: 'validation',
    };
  }

  // 기본 오류
  return {
    message: errorMessage.length > 100 ? '작업을 완료할 수 없습니다' : errorMessage,
    solution: '잠시 후 다시 시도해주세요. 문제가 계속되면 고객센터로 문의해주세요.',
    canRetry: true,
    errorType: 'unknown',
  };
}

/**
 * HTTP 상태 코드를 기반으로 사용자 친화적인 오류 메시지 생성
 */
export function getErrorFromStatusCode(status: number, defaultMessage?: string): UserFriendlyError {
  switch (status) {
    case 400:
      return {
        message: '잘못된 요청입니다',
        solution: '입력한 정보를 확인하고 다시 시도해주세요.',
        canRetry: false,
        errorType: 'validation',
      };
    case 401:
      return {
        message: '로그인이 필요합니다',
        solution: '다시 로그인해주세요.',
        canRetry: false,
        errorType: 'auth',
      };
    case 403:
      return {
        message: '접근 권한이 없습니다',
        solution: '이 작업을 수행할 권한이 없습니다.',
        canRetry: false,
        errorType: 'auth',
      };
    case 404:
      return {
        message: '요청한 정보를 찾을 수 없습니다',
        solution: '페이지를 새로고침하거나 이전 페이지로 돌아가주세요.',
        canRetry: true,
        errorType: 'server',
      };
    case 409:
      // 기기 ID 중복에 대한 특별한 메시지
      if (defaultMessage?.includes('기기 ID') || defaultMessage?.includes('이미 다른 환자에게 등록되어 있습니다')) {
        return {
          message: '이미 등록된 기기 ID입니다',
          solution: '다른 기기 ID를 사용하거나 기존 기기를 확인해주세요. 시뮬레이션 모드에서는 자동으로 새 ID가 생성됩니다.',
          canRetry: true,
          errorType: 'validation',
        };
      }
      
      return {
        message: '이미 등록된 정보입니다',
        solution: '다른 정보를 사용하거나 기존 정보를 확인해주세요.',
        canRetry: false,
        errorType: 'validation',
      };
    case 500:
    case 502:
    case 503:
      return {
        message: '서버에 일시적인 문제가 발생했습니다',
        solution: '잠시 후 다시 시도해주세요.',
        canRetry: true,
        errorType: 'server',
      };
    default:
      return {
        message: defaultMessage || '작업을 완료할 수 없습니다',
        solution: '잠시 후 다시 시도해주세요.',
        canRetry: true,
        errorType: 'unknown',
      };
  }
}

