/**
 * AI 서비스 API 프록시
 * CORS 문제를 해결하기 위해 Next.js API 라우트를 통해 프록시합니다.
 */

import { NextRequest, NextResponse } from 'next/server';

const AI_SERVICE_URL =
  process.env.NEXT_PUBLIC_AI_SERVICE_URL ||
  process.env.NEXT_PUBLIC_CARELINK_AI_SERVICE_URL ||
  'http://localhost:3001';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleRequest(request, params, 'GET');
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleRequest(request, params, 'POST');
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleRequest(request, params, 'PUT');
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleRequest(request, params, 'DELETE');
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleRequest(request, params, 'PATCH');
}

async function handleRequest(
  request: NextRequest,
  params: Promise<{ path: string[] }>,
  method: string
) {
  try {
    const { path } = await params;
    // 빈 경로 배열인 경우 (루트 요청: /api/ai-service/)
    // path가 [''] 또는 []일 수 있으므로 필터링
    const filteredPath = path.filter(p => p !== '');
    const pathString = filteredPath.length > 0 ? filteredPath.join('/') : '';
    
    // 쿼리 파라미터 가져오기
    const searchParams = request.nextUrl.searchParams;
    const queryString = searchParams.toString();
    
    // URL 구성 (빈 경로인 경우 루트로 처리)
    const url = pathString
      ? `${AI_SERVICE_URL}/${pathString}${queryString ? `?${queryString}` : ''}`
      : `${AI_SERVICE_URL}${queryString ? `?${queryString}` : ''}`;

    // 요청 본문 가져오기
    let body: string | undefined;
    if (method !== 'GET' && method !== 'DELETE') {
      try {
        // request.text()를 사용하여 원본 텍스트로 읽기
        // JSON 파싱은 AI 서비스에서 처리하도록 함
        body = await request.text();
        
        // 디버깅: 요청 본문 내용 확인 (개발 환경에서만)
        if (process.env.NODE_ENV === 'development' && body) {
          try {
            const parsed = JSON.parse(body);
            console.log('[AI Service Proxy] Request body:', JSON.stringify(parsed, null, 2));
          } catch {
            console.log('[AI Service Proxy] Request body (raw):', body.substring(0, 200));
          }
        }
      } catch (error) {
        console.error('[AI Service Proxy] Failed to read request body:', error);
      }
    }

    console.log('[AI Service Proxy] Requesting:', url); // 디버깅용
    if (body) {
      console.log('[AI Service Proxy] Request body length:', body.length); // 디버깅용
    }

    // AI 서비스로 요청 전달
    const requestHeaders: HeadersInit = {
      'Content-Type': request.headers.get('content-type') || 'application/json',
      ...(request.headers.get('authorization') && {
        Authorization: request.headers.get('authorization')!,
      }),
      ...(request.headers.get('x-api-key') && {
        'X-API-Key': request.headers.get('x-api-key')!,
      }),
    };
    
    // POST/PUT/PATCH 요청인데 body가 없으면 Content-Length: 0 설정
    const fetchOptions: RequestInit = {
      method,
      headers: requestHeaders,
    };
    
    if (body) {
      fetchOptions.body = body;
    } else if (method !== 'GET' && method !== 'DELETE') {
      // body가 없어도 Content-Length 헤더는 설정하지 않음 (빈 본문 허용)
    }
    
    const response = await fetch(url, fetchOptions);

    // 응답이 OK가 아닌 경우도 처리
    if (!response.ok) {
      let errorData: unknown;
      try {
        // JSON 응답인 경우 파싱
        errorData = await response.json();
      } catch {
        // JSON이 아닌 경우 텍스트로 처리
        errorData = await response.text();
      }
      
      console.error('[AI Service Proxy] AI Service returned error:', {
        status: response.status,
        statusText: response.statusText,
        body: errorData,
      });
      
      // 422 오류인 경우 더 자세한 로그 출력
      if (response.status === 422) {
        console.error('[AI Service Proxy] 422 Validation Error Details:', JSON.stringify(errorData, null, 2));
      }
      
      // 422 오류인 경우 FastAPI의 검증 오류 상세 정보 전달
      if (response.status === 422 && typeof errorData === 'object' && errorData !== null) {
        return NextResponse.json(
          {
            error: `AI Service returned ${response.status}: ${response.statusText}`,
            message: '요청 데이터 유효성 검증 실패',
            details: errorData,
          },
          { status: response.status }
        );
      }
      
      return NextResponse.json(
        {
          error: `AI Service returned ${response.status}: ${response.statusText}`,
          message: 'AI 서비스에서 오류가 발생했습니다',
          details: errorData,
        },
        { status: response.status }
      );
    }

    // 응답 데이터 가져오기
    const data = await response.text();
    let jsonData: unknown;
    try {
      jsonData = JSON.parse(data);
    } catch {
      jsonData = data;
    }

    // 응답 반환
    return NextResponse.json(jsonData, {
      status: response.status,
      statusText: response.statusText,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('[AI Service Proxy] Error:', error);
    
    // 더 자세한 오류 정보 제공
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isConnectionError = 
      errorMessage.includes('ECONNREFUSED') || 
      errorMessage.includes('fetch failed') ||
      errorMessage.includes('network') ||
      errorMessage.includes('Failed to fetch');
    
    return NextResponse.json(
      {
        error: errorMessage,
        message: isConnectionError 
          ? 'AI 서비스에 연결할 수 없습니다. 서비스가 실행 중인지 확인하세요.' 
          : 'AI 서비스 프록시 요청 실패',
        serviceUrl: AI_SERVICE_URL,
      },
      { status: 500 }
    );
  }
}

