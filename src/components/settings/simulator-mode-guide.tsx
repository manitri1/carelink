'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { HelpCircle, Sparkles, Radio, MapPin, BarChart3, ExternalLink, CheckCircle2 } from 'lucide-react';
import { HelpDialog } from '@/components/common/help-dialog';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';
import Link from 'next/link';

/**
 * 시뮬레이션 모드 가이드 컴포넌트
 * 시뮬레이션 모드에 대한 상세 설명과 사용 방법을 제공합니다.
 */
export function SimulatorModeGuide() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <HelpDialog
      title="시뮬레이션 모드란?"
      content={
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              시뮬레이션 모드는 실제 디바이스 없이도 CareLink의 모든 기능을 테스트할 수 있는 모드입니다.
            </p>
            
            <div className="grid gap-3 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className={getIconSize('sm') + ' text-primary'} />
                    <CardTitle className="text-sm">즉시 시작 가능</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    실제 디바이스를 구매하거나 설정할 필요 없이 바로 테스트할 수 있습니다.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className={getIconSize('sm') + ' text-primary'} />
                    <CardTitle className="text-sm">모든 기능 테스트</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    위치 추적, 경보, 통계 등 실제 디바이스와 동일한 기능을 사용할 수 있습니다.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold">주요 기능</h4>
            <div className="space-y-2">
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <Radio className={getIconSize('sm') + ' text-primary mt-0.5'} />
                <div className="flex-1">
                  <p className="text-sm font-medium">위치 추적</p>
                  <p className="text-xs text-muted-foreground">
                    시뮬레이션된 위치 데이터를 실시간으로 받아 지도에 표시합니다.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <MapPin className={getIconSize('sm') + ' text-primary mt-0.5'} />
                <div className="flex-1">
                  <p className="text-sm font-medium">안전 구역 경보</p>
                  <p className="text-xs text-muted-foreground">
                    안전 구역을 벗어나면 경보가 발생합니다.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <BarChart3 className={getIconSize('sm') + ' text-primary mt-0.5'} />
                <div className="flex-1">
                  <p className="text-sm font-medium">통계 및 분석</p>
                  <p className="text-xs text-muted-foreground">
                    이동 패턴과 활동 통계를 확인할 수 있습니다.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t">
            <h4 className="text-sm font-semibold">트래킹 테스트와의 관계</h4>
            <p className="text-sm text-muted-foreground">
              트래킹 테스트 페이지에서 시뮬레이션 데이터를 포함하여 조회할 수 있습니다.
              "시뮬레이터 데이터 포함" 옵션을 체크하면 시뮬레이션으로 생성된 위치 데이터도 함께 표시됩니다.
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/tracking-test" target="_blank">
                트래킹 테스트 페이지 보기
                <ExternalLink className={getIconSize('sm') + ' ml-2'} />
              </Link>
            </Button>
          </div>

          <div className="space-y-3 pt-4 border-t">
            <h4 className="text-sm font-semibold">실제 디바이스로 전환</h4>
            <p className="text-sm text-muted-foreground">
              언제든지 실제 디바이스(Smart Tag2 또는 Traccar)로 전환할 수 있습니다.
              시뮬레이션 데이터는 별도로 보관되며, 실제 데이터와 구분되어 표시됩니다.
            </p>
          </div>
        </div>
      }
      size="md"
      triggerText="시뮬레이션 모드란?"
    />
  );
}

