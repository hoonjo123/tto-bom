import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { AppShell } from "@/components/layout/AppShell";
import { ThemeSync } from "@/components/theme/ThemeSync";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const sans = localFont({
  variable: "--font-sans",
  src: [
    { path: "./fonts/ttobom-sans-400.woff2", weight: "400" },
    { path: "./fonts/ttobom-sans-500.woff2", weight: "500" },
    { path: "./fonts/ttobom-sans-600.woff2", weight: "600" },
  ],
});

const TITLE = "또봄 | 토익 단어장";
const DESCRIPTION =
  "저절로 외워지는 토익 단어. 하루에 조금씩 문제로 풀며 외워요.";

export const metadata: Metadata = {
  metadataBase: new URL("https://tto-bom.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: "또봄",
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#f7fafc",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      data-theme="light"
      suppressHydrationWarning
      className={sans.variable}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ThemeSync />
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
