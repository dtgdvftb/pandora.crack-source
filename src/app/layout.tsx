import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "🌍 世界生活模拟器 · 富豪版",
  description: "环球生活、投资、创作、社交、建国的模拟游戏",
};
export const viewport: Viewport = { themeColor: "#0f1a12", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
