import type { Metadata } from "next";
import { Geist_Mono, Hanken_Grotesk } from "next/font/google";
import { Footer, Header } from "@/components/site";
import { savedOnly } from "@/lib/mode";
import "./globals.css";

const brand = Hanken_Grotesk({ variable: "--font-brand", subsets: ["latin", "latin-ext"] });
const code = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const description =
  "Turns a customer's order dispute, in any language, into a checked case. A model proposes, code decides. Try to break the checks yourself.";

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "Dispute Normalizer", template: "%s · Dispute Normalizer" },
  description,
  openGraph: { title: "Dispute Normalizer", description, type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${brand.variable} ${code.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-surface focus:p-3">
          Skip to content
        </a>
        <Header live={!savedOnly} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
