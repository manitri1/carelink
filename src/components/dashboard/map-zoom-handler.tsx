'use client';

import { useEffect } from 'react';
import { useMapEvents } from 'react-leaflet';

interface MapZoomHandlerProps {
  onZoomChange: (zoom: number) => void;
}

/**
 * MapZoomHandler 컴포넌트
 * Leaflet 지도의 줌 레벨 변경을 감지하고 콜백을 호출합니다.
 */
export function MapZoomHandler({ onZoomChange }: MapZoomHandlerProps) {
  const map = useMapEvents({
    zoomend: () => {
      const currentZoom = map.getZoom();
      onZoomChange(currentZoom);
    },
  });

  // 초기 줌 레벨 설정
  useEffect(() => {
    const initialZoom = map.getZoom();
    onZoomChange(initialZoom);
  }, [map, onZoomChange]);

  return null;
}

