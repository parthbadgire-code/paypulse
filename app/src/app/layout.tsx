import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AppProviders } from "@/components/providers/app-providers";
import { site } from "@/config/site";
import { gabarito, onest } from "@/lib/fonts";
import { BEAT } from "@/lib/motion";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: site.url ? new URL(site.url) : undefined,
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
};

/** CSS animations read the same tempo as the scripted ones. */
const tempo = { "--beat": `${BEAT}s` } as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${gabarito.variable} ${onest.variable}`}
      style={tempo}
    >
      <body className="flex min-h-dvh flex-col">
        <AppProviders>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </AppProviders>
      </body>
    </html>
  );
}
