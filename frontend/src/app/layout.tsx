import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VN Labor Law RAG — Hệ Thống Tra Cứu & Tham Mưu Pháp Luật Lao Động",
  description:
    "Hệ thống hỏi đáp pháp luật lao động Việt Nam sử dụng Effect-Aware Knowledge Graph RAG kết hợp Phòng tác chiến War Room Đa tác nhân 5 bước.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full bg-[#f8fafc] text-[#0f172a] font-sans">
        <a href="#main-content" className="skip-link visually-hidden">
          Bỏ qua thanh điều hướng, đi tới nội dung chính
        </a>
        {children}
      </body>
    </html>
  );
}
