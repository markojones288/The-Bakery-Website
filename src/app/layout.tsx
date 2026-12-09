import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "The Bakery — Photo & Video Studio in Barrio Logan, San Diego", template: "%s — The Bakery" },
  description:
    "A 2,000 sqft photo and video studio in San Diego’s Barrio Logan. White cyclorama, afternoon light and a mid-century lounge. Book online from $95/hr.",
  openGraph: { type: "website", siteName: "The Bakery", images: ["/images/studio-hero.jpg"] },
  icons: { icon: "/brand/icon-dark.svg" },
};

export const viewport: Viewport = { themeColor: "#f5f7eb" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
