"use client";

import { useEffect, useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Play, 
  Square, 
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface LogEntry {
  type: string;
  timestamp: string;
  channel?: string;
  direction?: string;
  event?: any;
  error?: string;
}

export default function MicroservicesLogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [filterChannel, setFilterChannel] = useState<string>("all");
  const eventSourceRef = useRef<EventSource | null>(null);
  const logsRef = useRef<LogEntry[]>([]);

  // 마이크로 서비스 상태 확인
  const { data: statusData } = useQuery({
    queryKey: ["microservices-status"],
    queryFn: async () => {
      const response = await fetch("/api/microservices/status");
      if (!response.ok) throw new Error("상태 확인 실패");
      return response.json();
    },
    refetchInterval: 10000, // 10초마다 갱신
  });

  // 로그 추가 (최대 1000개 유지)
  const addLog = (entry: LogEntry) => {
    if (isPaused) return;
    
    logsRef.current = [...logsRef.current, entry].slice(-1000);
    setLogs([...logsRef.current]);
  };

  // SSE 연결
  useEffect(() => {
    const eventSource = new EventSource("/api/microservices/logs/stream");
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      console.log("[Microservices Logs] SSE 연결됨");
      setIsConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "connected") {
          setIsConnected(true);
          addLog({
            type: "system",
            timestamp: data.timestamp,
            event: { message: "마이크로 서비스 로그 모니터링 시작", channels: data.channels },
          });
        } else if (data.type === "heartbeat") {
          // Heartbeat는 로그에 추가하지 않음
          return;
        } else if (data.type === "event") {
          addLog(data);
        } else if (data.type === "error") {
          addLog(data);
        }
      } catch (error) {
        console.error("[Microservices Logs] 데이터 파싱 오류:", error);
      }
    };

    eventSource.onerror = (error) => {
      console.error("[Microservices Logs] SSE 오류:", error);
      setIsConnected(false);
      eventSource.close();
    };

    return () => {
      eventSource.close();
      eventSourceRef.current = null;
    };
  }, []);

  // 필터링된 로그
  const filteredLogs = filterChannel === "all" 
    ? logs 
    : logs.filter(log => log.channel === filterChannel);

  // 로그 포맷팅
  const formatLogEntry = (entry: LogEntry) => {
    const time = new Date(entry.timestamp).toLocaleTimeString("ko-KR");
    
    if (entry.type === "system") {
      return (
        <div className="flex items-start gap-2 p-2 border-b border-gray-200 dark:border-gray-800">
          <span className="text-xs text-gray-500 dark:text-gray-400">{time}</span>
          <Badge variant="outline" className="bg-blue-50 dark:bg-blue-950">
            시스템
          </Badge>
          <span className="text-sm">{entry.event?.message}</span>
        </div>
      );
    }

    if (entry.type === "error") {
      return (
        <div className="flex items-start gap-2 p-2 border-b border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20">
          <span className="text-xs text-gray-500 dark:text-gray-400">{time}</span>
          <Badge variant="destructive">오류</Badge>
          <span className="text-sm text-red-600 dark:text-red-400">{entry.error}</span>
        </div>
      );
    }

    const channelColors: Record<string, string> = {
      "location.received": "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200",
      "geofence.exit": "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200",
      "ai.prediction": "bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200",
      "emergency.triggered": "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200",
    };

    const channelName = entry.channel || "unknown";
    const colorClass = channelColors[channelName] || "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200";

    return (
      <div className="flex items-start gap-2 p-2 border-b border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900/50">
        <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[80px]">{time}</span>
        <Badge className={colorClass}>{channelName}</Badge>
        <Badge variant="outline" className="bg-green-50 dark:bg-green-950">
          {entry.direction === "received" ? "수신" : "발행"}
        </Badge>
        <div className="flex-1 min-w-0">
          <pre className="text-xs overflow-x-auto whitespace-pre-wrap break-words">
            {JSON.stringify(entry.event, null, 2)}
          </pre>
        </div>
      </div>
    );
  };

  // 통계 계산
  const stats = {
    total: logs.length,
    locationReceived: logs.filter(l => l.channel === "location.received").length,
    geofenceExit: logs.filter(l => l.channel === "geofence.exit").length,
    aiPrediction: logs.filter(l => l.channel === "ai.prediction").length,
    emergencyTriggered: logs.filter(l => l.channel === "emergency.triggered").length,
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">마이크로 서비스 통신 로그</h1>
          <p className="text-muted-foreground mt-2">
            Redis 이벤트 버스를 통한 마이크로 서비스 간 데이터 송수신 모니터링
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isConnected ? "default" : "destructive"}>
            {isConnected ? "연결됨" : "연결 끊김"}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? <Play className="h-4 w-4 mr-2" /> : <Square className="h-4 w-4 mr-2" />}
            {isPaused ? "재개" : "일시정지"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLogs([]);
              logsRef.current = [];
            }}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            지우기
          </Button>
        </div>
      </div>

      {/* 마이크로 서비스 상태 */}
      {statusData && (
        <Card>
          <CardHeader>
            <CardTitle>마이크로 서비스 통신 상태</CardTitle>
            <CardDescription>Redis 및 AI 서비스 연결 상태</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  {statusData.services?.redis?.status === "connected" ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                  <div>
                    <p className="font-medium">Redis</p>
                    <p className="text-sm text-muted-foreground">
                      {statusData.services?.redis?.url || "N/A"}
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    statusData.services?.redis?.status === "connected"
                      ? "default"
                      : "destructive"
                  }
                >
                  {statusData.services?.redis?.status === "connected"
                    ? "연결됨"
                    : "연결 끊김"}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  {statusData.services?.aiService?.status === "healthy" ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : statusData.services?.aiService?.status === "unreachable" ? (
                    <XCircle className="h-5 w-5 text-red-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-yellow-600" />
                  )}
                  <div>
                    <p className="font-medium">AI 서비스</p>
                    <p className="text-sm text-muted-foreground">
                      {statusData.services?.aiService?.url || "N/A"}
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    statusData.services?.aiService?.status === "healthy"
                      ? "default"
                      : statusData.services?.aiService?.status === "unreachable"
                      ? "destructive"
                      : "secondary"
                  }
                >
                  {statusData.services?.aiService?.status === "healthy"
                    ? "정상"
                    : statusData.services?.aiService?.status === "unreachable"
                    ? "연결 불가"
                    : "비정상"}
                </Badge>
              </div>
            </div>
            {statusData.services?.aiService?.error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg">
                <p className="text-sm text-red-600 dark:text-red-400">
                  오류: {statusData.services.aiService.error}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">전체 이벤트</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">위치 수신</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.locationReceived}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Geo-fence 이탈</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.geofenceExit}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">AI 예측</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{stats.aiPrediction}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">긴급 신고</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.emergencyTriggered}</div>
          </CardContent>
        </Card>
      </div>

      {/* 로그 뷰어 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>이벤트 로그</CardTitle>
              <CardDescription>
                실시간으로 수신되는 마이크로 서비스 간 통신 이벤트
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Tabs value={filterChannel} onValueChange={setFilterChannel}>
                <TabsList>
                  <TabsTrigger value="all">전체</TabsTrigger>
                  <TabsTrigger value="location.received">위치 수신</TabsTrigger>
                  <TabsTrigger value="geofence.exit">Geo-fence</TabsTrigger>
                  <TabsTrigger value="ai.prediction">AI 예측</TabsTrigger>
                  <TabsTrigger value="emergency.triggered">긴급 신고</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[600px] w-full overflow-y-auto border rounded-md">
            {filteredLogs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {isPaused ? "일시정지 중..." : "이벤트를 기다리는 중..."}
              </div>
            ) : (
              <div className="space-y-0">
                {filteredLogs.map((log, index) => (
                  <div key={index}>{formatLogEntry(log)}</div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

