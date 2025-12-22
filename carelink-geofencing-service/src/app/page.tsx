/**
 * 루트 페이지
 */
import { config } from "@/lib/config";

export default function HomePage() {
  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>{config.app.name}</h1>
      <p>Version: {config.app.version}</p>
      <p>Status: Running</p>
      <p>
        <a href="/api/v1/health">Health Check</a>
      </p>
    </div>
  );
}

