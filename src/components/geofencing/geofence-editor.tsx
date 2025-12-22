'use client';

import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Polygon, useMapEvents } from 'react-leaflet';
import { FeatureGroup } from 'react-leaflet';
import dynamic from 'next/dynamic';
import L from 'leaflet';

// leaflet-draw를 동적으로 import하여 클라이언트 사이드에서만 로드
// Leaflet은 이미 모듈 레벨에서 전역에 설정됨
// CSS는 globals.css에서 정적으로 로드됨
const EditControl = dynamic(
  async () => {
    // react-leaflet-draw 동적 로드
    const mod = await import('react-leaflet-draw');
    return mod.EditControl;
  },
  { 
    ssr: false,
    loading: () => null, // 로딩 중에는 아무것도 표시하지 않음
  }
);
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { createGeoFence, type GeoFence, type CreateGeoFenceRequest } from '@/lib/geofencing/api';
import type { GeoJSON } from 'geojson';

// Leaflet을 전역에 설정하여 leaflet-draw가 찾을 수 있도록 함
if (typeof window !== 'undefined') {
  // window.L이 없으면 설정
  if (!(window as any).L) {
    (window as any).L = L;
  }
  // Leaflet 기본 아이콘 설정
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  });
}

interface GeoFenceEditorProps {
  patientId: string;
  userId: string;
  existingGeoFences?: GeoFence[];
  onSave: (geoFence: GeoFence) => Promise<void>;
  onCancel: () => void;
  initialCenter?: [number, number];
}

export function GeoFenceEditor({
  patientId,
  userId,
  existingGeoFences = [],
  onSave,
  onCancel,
  initialCenter = [37.5665, 126.978],
}: GeoFenceEditorProps) {
  const [geoFenceName, setGeoFenceName] = useState('');
  const [bufferDistance, setBufferDistance] = useState(10);
  const [drawnLayer, setDrawnLayer] = useState<L.Layer | null>(null);
  const [geoFenceType, setGeoFenceType] = useState<'circle' | 'polygon' | null>(null);
  const [geometry, setGeometry] = useState<GeoJSON.Geometry | null>(null);
  const featureGroupRef = useRef<L.FeatureGroup>(null);
  const { toast } = useToast();

  const handleDrawCreated = (e: L.DrawEvents.Created) => {
    const layer = e.layer;
    setDrawnLayer(layer);
    featureGroupRef.current?.addLayer(layer);

    // Layer를 GeoJSON으로 변환
    const geoJson = layer.toGeoJSON();
    setGeometry(geoJson.geometry);

    // 타입 결정
    if (layer instanceof L.Circle) {
      setGeoFenceType('circle');
    } else if (layer instanceof L.Polygon || layer instanceof L.Rectangle) {
      setGeoFenceType('polygon');
    }
  };

  const handleDrawDeleted = () => {
    setDrawnLayer(null);
    setGeometry(null);
    setGeoFenceType(null);
  };

  const handleSave = async () => {
    if (!geoFenceName.trim()) {
      toast({
        title: '이름 입력 필요',
        description: 'Geo-fence 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    if (!geometry || !geoFenceType) {
      toast({
        title: '영역 그리기 필요',
        description: '지도에서 안전 구역을 그려주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const request: CreateGeoFenceRequest = {
        patientId,
        userId,
        name: geoFenceName,
        type: geoFenceType,
        geometry,
        isActive: true,
        bufferDistance: bufferDistance > 0 ? bufferDistance : undefined,
      };

      const created = await createGeoFence(request);
      await onSave(created);

      toast({
        title: '저장 완료',
        description: 'Geo-fence가 성공적으로 생성되었습니다.',
      });
    } catch (error) {
      console.error('[GeoFenceEditor] Error saving geofence:', error);
      toast({
        title: '저장 실패',
        description: error instanceof Error ? error.message : 'Geo-fence 저장에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const drawOptions = {
    position: 'topright' as const,
    draw: {
      circle: true,
      circlemarker: false,
      polygon: {
        allowIntersection: false,
        showArea: true,
      },
      rectangle: false,
      marker: false,
      polyline: false,
    },
    edit: {
      featureGroup: featureGroupRef.current || undefined,
      remove: true,
    },
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>안전 구역 설정</CardTitle>
          <CardDescription>
            지도에서 원 또는 다각형을 그려 안전 구역을 설정하세요
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">이름</Label>
            <Input
              id="name"
              value={geoFenceName}
              onChange={(e) => setGeoFenceName(e.target.value)}
              placeholder="예: 집, 공원, 병원"
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="buffer">버퍼 거리 (미터)</Label>
            <Input
              id="buffer"
              type="number"
              min="0"
              max="1000"
              value={bufferDistance}
              onChange={(e) => setBufferDistance(Number(e.target.value))}
              placeholder="10"
            />
            <p className="text-sm text-muted-foreground">
              위치 오차를 고려한 추가 거리 (기본값: 10m)
            </p>
          </div>

          <div className="h-[500px] w-full rounded-lg overflow-hidden border">
            <MapContainer
              center={initialCenter}
              zoom={15}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FeatureGroup ref={featureGroupRef}>
                <EditControl
                  position="topright"
                  onCreated={handleDrawCreated}
                  onDeleted={handleDrawDeleted}
                  draw={drawOptions.draw}
                  edit={drawOptions.edit}
                />
              </FeatureGroup>
              {existingGeoFences.map((gf) => {
                if (gf.type === 'circle' && gf.geometry.type === 'Point') {
                  const center: [number, number] = [
                    gf.geometry.coordinates[1],
                    gf.geometry.coordinates[0],
                  ];
                  const radius = 100; // 기본 반경 (실제로는 geometry에서 추출해야 함)
                  return (
                    <Circle
                      key={gf.id}
                      center={center}
                      radius={radius}
                      pathOptions={{ color: 'blue', fillOpacity: 0.2 }}
                    />
                  );
                } else if (gf.type === 'polygon' && gf.geometry.type === 'Polygon') {
                  const positions = gf.geometry.coordinates[0].map((coord) => [
                    coord[1],
                    coord[0],
                  ]) as [number, number][];
                  return (
                    <Polygon
                      key={gf.id}
                      positions={positions}
                      pathOptions={{ color: 'blue', fillOpacity: 0.2 }}
                    />
                  );
                }
                return null;
              })}
            </MapContainer>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onCancel}>
              취소
            </Button>
            <Button onClick={handleSave} disabled={!geoFenceName || !geometry}>
              저장
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

