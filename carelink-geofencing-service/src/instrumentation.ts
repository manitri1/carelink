/**
 * Next.js Instrumentation
 * 서버 시작 시 자동으로 실행됩니다.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startGeofencingWorker } = await import("@/lib/events/subscriber");
    
    try {
      await startGeofencingWorker();
      console.log("[Instrumentation] Geo-fencing worker started");
    } catch (error) {
      console.error("[Instrumentation] Failed to start geo-fencing worker:", error);
      // 에러가 발생해도 서버는 계속 실행되도록 함
    }
  }
}

