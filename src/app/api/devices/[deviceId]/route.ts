import { NextRequest, NextResponse } from 'next/server';
import {
  findDeviceById,
  deleteDevice as deleteDeviceFromDb,
} from '@/lib/location/db';
import { verifyAccessToken } from '@/lib/auth/jwt';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    await verifyAccessToken(token);

    const device = await findDeviceById(deviceId);
    if (!device) {
      return NextResponse.json(
        { error: '기기를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // TODO: 권한 확인 (환자 소유자 확인)

    const deleted = await deleteDeviceFromDb(deviceId);

    if (!deleted) {
      return NextResponse.json(
        { error: '기기 삭제에 실패했습니다.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Delete device error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to delete device',
      },
      { status: 500 }
    );
  }
}

