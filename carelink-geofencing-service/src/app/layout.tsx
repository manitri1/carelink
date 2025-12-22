/**
 * 루트 레이아웃
 */
import "./globals.css";

export const metadata = {
  title: "CareLink Geo-fencing Service",
  description: "Geo-fencing 경보 시스템 (F4)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}

