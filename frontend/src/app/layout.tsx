import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Корпусная мебель на заказ в Алматы",
  description:
    "Производство корпусной мебели на заказ в Алматы: кухни, шкафы-купе, гардеробные, прихожие, детские и коммерческая мебель.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Noto+Serif:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FAF8F5] text-[#1C1917] antialiased">
        {children}
      </body>
    </html>
  );
}
