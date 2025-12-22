/**
 * Next.js Instrumentation
 * 서버 시작 시 자동으로 실행됩니다.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startEmergencyWorker } = await import("@/lib/events/subscriber");
    
    try {
      await startEmergencyWorker();
      console.log("[Instrumentation] Emergency worker started");
    } catch (error) {
      console.error("[Instrumentation] Failed to start emergency worker:", error);
    }
  }
}

