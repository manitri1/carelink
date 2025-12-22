'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth-store';
import type { Device } from '@/lib/location/types';

async function fetchDevices(
  patientId: string,
  token: string
): Promise<Device[]> {
  const response = await fetch(`/api/devices?patientId=${patientId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch devices');
  }

  const data = await response.json();
  return data.devices || [];
}

export function useDevices(patientId: string | null) {
  const { token } = useAuthStore();

  return useQuery({
    queryKey: ['devices', patientId],
    queryFn: () => {
      if (!patientId || !token) {
        throw new Error('Patient ID and token are required');
      }
      return fetchDevices(patientId, token);
    },
    enabled: !!patientId && !!token,
  });
}

