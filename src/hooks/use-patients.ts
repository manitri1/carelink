'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth-store';
import type { Patient } from '@/lib/location/types';

async function fetchPatients(token: string): Promise<Patient[]> {
  const response = await fetch('/api/patients', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('인증이 만료되었습니다. 다시 로그인해주세요.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || '환자 목록을 불러오는데 실패했습니다.');
  }

  const data = await response.json();
  return data.patients || [];
}

export function usePatients() {
  const { token } = useAuthStore();

  return useQuery({
    queryKey: ['patients'],
    queryFn: () => {
      if (!token) {
        throw new Error('Token is required');
      }
      return fetchPatients(token);
    },
    enabled: !!token,
  });
}

