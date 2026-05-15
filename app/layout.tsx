import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "급여·4대보험 실무 챗봇 MVP",
  description: "PDF 문서를 검색해 출처와 함께 답변하는 RAG 챗봇"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
