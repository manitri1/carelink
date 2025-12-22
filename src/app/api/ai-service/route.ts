/**
 * AI 서비스 API 프록시 - 루트 엔드포인트
 * /api/ai-service (루트 경로) 요청을 처리합니다.
 */

import { NextRequest, NextResponse } from 'next/server';

const AI_SERVICE_URL =
  process.env.NEXT_PUBLIC_AI_SERVICE_URL ||
  process.env.NEXT_PUBLIC_CARELINK_AI_SERVICE_URL ||
  'http://localhost:3001';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const queryString = searchParams.toString();
    const url = `${AI_SERVICE_URL}${queryString ? `?${queryString}` : ''}`;

    console.log('[AI Service Proxy] Requesting:', url); // 디버깅용

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(request.headers.get('authorization') && {
          Authorization: request.headers.get('authorization')!,
        }),
        ...(request.headers.get('x-api-key') && {
          'X-API-Key': request.headers.get('x-api-key')!,
        }),
      },
    });

    // 응답이 OK가 아닌 경우도 처리
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[AI Service Proxy] AI Service returned error:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      
      return NextResponse.json(
        {
          error: `AI Service returned ${response.status}: ${response.statusText}`,
          message: 'AI 서비스에서 오류가 발생했습니다',
          details: errorText,
        },
        { status: response.status }
      );
    }

    const data = await response.text();
    let jsonData: unknown;
    try {
      jsonData = JSON.parse(data);
    } catch {
      jsonData = data;
    }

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

