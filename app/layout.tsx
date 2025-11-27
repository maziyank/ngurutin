import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "SurveyRank - Tebak Urutan Statistik",
  description: "Game kuis interaktif di mana pemain harus mengurutkan item berdasarkan data statistik nyata.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet" />
        <style dangerouslySetInnerHTML={{__html: `
          body { font-family: 'Inter', sans-serif; background-color: #f3f4f6; }
          ::-webkit-scrollbar { width: 8px; }
          ::-webkit-scrollbar-track { background: #f1f1f1; }
          ::-webkit-scrollbar-thumb { background: #c7c7c7; border-radius: 4px; }
          ::-webkit-scrollbar-thumb:hover { background: #a8a8a8; }
        `}} />
      </head>
      <body>{children}</body>
    </html>
  );
}
