import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "Burnline — Stop overpaying for LLM tokens",
  description:
    "Describe your LLM workload or enter token counts. Get a deterministic cost breakdown across seven providers with model downgrades, caching, routing, and batch savings.",
  openGraph: {
    title: "Burnline — Stop overpaying for LLM tokens",
    description:
      "Free LLM cost audit across OpenAI, Anthropic, Google, Mistral, DeepSeek, Together AI (Llama), and Groq. Zero login, deterministic math, shareable report link.",
    type: "website",
    siteName: "Burnline",
  },
  twitter: {
    card: "summary_large_image",
    title: "Burnline — Stop overpaying for LLM tokens",
    description:
      "Find cheaper models, caching, batch, and routing savings across seven LLM providers in 60 seconds.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body className="bg-[#FAF9F6] font-sans text-[#18181B] antialiased selection:bg-[#0F6B4E]/15 selection:text-[#0B543D]">
        {children}
      </body>
    </html>
  );
}
