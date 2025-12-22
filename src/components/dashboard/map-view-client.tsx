'use client';

import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LocationLog } from '@/lib/location/types';
import { detectStationaryLocation, filterActualMovement } from '@/lib/location/filtering';
import { MarkerInfoCard } from './marker-info-card';
import { Button } from '@/components/ui/button';
import { X, Filter } from 'lucide-react';
import { MapZoomHandler } from './map-zoom-handler';

// Leaflet 기본 아이콘 설정
if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  });
}

interface MapViewProps {
  location?: LocationLog | null;
  locations?: LocationLog[];
  height?: string;
  maxPoints?: number; // 최대 표시 포인트 수
  timeRange?: { start: Date; end: Date }; // 시간 범위 필터
}

function MapUpdater({ location }: { location?: LocationLog | null }) {
  const map = useMap();

  useEffect(() => {
    if (location && map) {
      // 위치가 변경되었을 때만 지도 중심 이동
      const newCenter: [number, number] = [location.latitude, location.longitude];
      const currentCenter = map.getCenter();
      
      // Leaflet의 distance 메서드 사용 (미터 단위)
      const distance = currentCenter.distanceTo(L.latLng(newCenter));
      
      // 10m 이상 이동한 경우에만 지도 중심 이동 (너무 자주 이동하지 않도록)
      if (distance > 10) {
        map.setView(newCenter, map.getZoom(), {
          animate: true,
          duration: 0.5,
        });
      }
    }
  }, [location, map]);

  return null;
}

export function MapView({ location, locations = [], height = '500px', maxPoints, timeRange }: MapViewProps) {
  const [selectedMarker, setSelectedMarker] = useState<LocationLog | null>(null);
  const [zoomLevel, setZoomLevel] = useState(15);

  const defaultCenter: [number, number] = location
    ? [location.latitude, location.longitude]
    : [37.5665, 126.978]; // 서울시청 기본 위치

  const defaultZoom = location ? 15 : 13;

  // 시간 범위 필터링
  const filteredByTimeRange = useMemo(() => {
    if (!timeRange) return locations;
    return locations.filter((loc) => {
      const timestamp = new Date(loc.timestamp);
      return timestamp >= timeRange.start && timestamp <= timeRange.end;
    });
  }, [locations, timeRange]);

  // 최대 포인트 수 제한
  const displayedLocations = useMemo(() => {
    let filtered = filteredByTimeRange;
    
    // 최대 포인트 수 제한
    if (maxPoints && filtered.length > maxPoints) {
      // 균등하게 샘플링
      const step = Math.ceil(filtered.length / maxPoints);
      filtered = filtered.filter((_, index) => index % step === 0 || index === filtered.length - 1);
    }

    return filtered;
  }, [filteredByTimeRange, maxPoints]);

  // 줌 레벨에 따른 경로 단순화 (줌 레벨이 낮을수록 더 단순화)
  const simplifiedLocations = useMemo(() => {
    if (zoomLevel >= 15) {
      return displayedLocations; // 높은 줌: 모든 포인트 표시
    } else if (zoomLevel >= 12) {
      // 중간 줌: 50% 샘플링
      return displayedLocations.filter((_, index) => index % 2 === 0 || index === displayedLocations.length - 1);
    } else {
      // 낮은 줌: 25% 샘플링
      return displayedLocations.filter((_, index) => index % 4 === 0 || index === displayedLocations.length - 1);
    }
  }, [displayedLocations, zoomLevel]);

  // 고정 위치 감지
  const stationaryResult = useMemo(() => {
    if (simplifiedLocations.length < 3) {
      return { isStationary: false };
    }
    return detectStationaryLocation(simplifiedLocations, 20, 3);
  }, [simplifiedLocations]);

  // 실제 이동 경로 필터링 (GPS 오차 제거)
  const filteredLocations = useMemo(() => {
    if (simplifiedLocations.length <= 1) {
      return simplifiedLocations;
    }
    // 10m 이상 이동한 경우만 경로에 포함
    return filterActualMovement(simplifiedLocations, 10);
  }, [simplifiedLocations]);

  // 경로선 표시 여부 결정
  const shouldShowPath = useMemo(() => {
    // 고정 위치가 아니고, 필터링된 위치가 2개 이상일 때만 경로선 표시
    if (stationaryResult.isStationary) {
      return false;
    }
    return filteredLocations.length > 1;
  }, [stationaryResult, filteredLocations]);

  return (
    <div style={{ height, width: '100%' }} className="rounded-lg overflow-hidden">
      <MapContainer
        center={defaultCenter}
        zoom={defaultZoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {/* 고정 위치일 때 원형 영역 표시 */}
        {stationaryResult.isStationary && stationaryResult.center && stationaryResult.radius && (
          <Circle
            center={[stationaryResult.center.latitude, stationaryResult.center.longitude]}
            radius={stationaryResult.radius}
            pathOptions={{
              color: '#10b981',
              fillColor: '#10b981',
              fillOpacity: 0.2,
              weight: 2,
              opacity: 0.5,
            }}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">고정 위치</p>
                <p>반경: {stationaryResult.radius.toFixed(1)}m</p>
                <p>위치 개수: {stationaryResult.pointCount}개</p>
              </div>
            </Popup>
          </Circle>
        )}
        {/* 경로선 제거 - 마커만 표시 */}
        {location && (
          <>
            <MapUpdater location={location} />
            <Marker 
              position={[location.latitude, location.longitude]}
              icon={L.icon({
                iconUrl: location.isSimulation
                  ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png'
                  : 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41],
              })}
              eventHandlers={{
                click: () => setSelectedMarker(location),
              }}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-semibold">
                    {location.isSimulation ? '시뮬레이션 위치' : '현재 위치'}
                  </p>
                  {location.isSimulation && (
                    <p className="text-xs text-orange-600 dark:text-orange-400 mb-1">
                      테스트 모드
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">클릭하여 상세 정보 보기</p>
                </div>
              </Popup>
            </Marker>
          </>
        )}
        <MapZoomHandler onZoomChange={setZoomLevel} />
        {/* 이전 위치 마커들 (더 작게 표시) */}
        {simplifiedLocations
          .filter((loc) => !location || loc.id !== location.id) // 현재 위치 마커 제외
          .map((loc, index) => (
            <Marker
              key={loc.id}
              position={[loc.latitude, loc.longitude]}
              opacity={0.6}
              icon={L.icon({
                iconUrl: loc.isSimulation
                  ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png'
                  : 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                iconSize: [15, 24], // 더 작게 (기존 20x32에서 15x24로)
                iconAnchor: [7, 24],
                popupAnchor: [1, -22],
                shadowSize: [24, 24],
              })}
              eventHandlers={{
                click: () => setSelectedMarker(loc),
              }}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-semibold">
                    {loc.isSimulation ? `시뮬레이션 위치 #${index + 1}` : `이전 위치 #${index + 1}`}
                  </p>
                  {loc.isSimulation && (
                    <p className="text-xs text-orange-600 dark:text-orange-400 mb-1">
                      테스트 모드
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">클릭하여 상세 정보 보기</p>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
      
      {/* 마커 정보 카드 오버레이 */}
      {selectedMarker && (
        <div className="absolute top-4 right-4 z-[1000] max-w-sm">
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-background shadow-md z-10"
              onClick={() => setSelectedMarker(null)}
            >
              <X className="h-3 w-3" />
            </Button>
            <MarkerInfoCard
              location={selectedMarker}
              isCurrent={selectedMarker.id === location?.id}
              onClose={() => setSelectedMarker(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

