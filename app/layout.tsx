import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { ShieldCheck } from "lucide-react";
import { SiteSidebar, SiteTopBar } from "@/components/site-nav";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Moments · Amanet",
  description: "Social listening for life events",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {/* Sidebar on the left (wide screens); the page on the right */}
        <div className="flex min-h-dvh">
          <SiteSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <SiteTopBar />
            {children}
            <footer className="border-t">
              <p className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 text-xs text-muted-foreground sm:px-8">
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                Public data and official APIs only. Nothing is sent automatically. A person
                reviews every message.
              </p>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
