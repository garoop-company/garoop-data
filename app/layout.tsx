import type { Metadata } from "next";
import "./globals.css";
import { GaruchanFloat } from "@/components/garuchan-float";

const title = "Garoop Data";
const description = "GaroopのJSONデータ公開用プロジェクト";
const images = [{ url: "/og/home.png", width: 1200, height: 630, alt: "Garoop Data｜公開データを探す" }];

export const metadata: Metadata = {
  metadataBase: new URL("https://data.garoop.jp"),
  title,
  description,
  openGraph: { title, description, siteName: title, type: "website", images },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        {children}
        <GaruchanFloat />
      </body>
    </html>
  );
}
