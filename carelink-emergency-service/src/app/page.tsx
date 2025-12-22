import { config } from "@/lib/config";

export default function Home() {
  return (
    <div style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>{config.app.name}</h1>
      <p>Version: {config.app.version}</p>
      <p>Status: Running</p>
      <p>Port: {config.app.port}</p>
    </div>
  );
}

