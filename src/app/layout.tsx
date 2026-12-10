import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TextReveal } from "@/components/text-reveal";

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
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Hide headings before first paint so they can mask in; give up after 4s if scripts never run. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var d=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('reveal-on');setTimeout(function(){if(!window.__revealReady)d.classList.remove('reveal-on')},4000)})()",
          }}
        />
      </head>
      <body>
        {children}
        <TextReveal />
      </body>
    </html>
  );
}
