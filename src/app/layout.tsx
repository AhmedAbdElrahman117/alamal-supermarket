import type { Metadata } from "next";
import { Cairo, Instrument_Sans, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/providers/AppProviders";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const redHatText = Red_Hat_Text({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-red-hat-text",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const redHatMono = Red_Hat_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-red-hat-mono",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "El Amal Market — الأمل ماركت | Egyptian Online Supermarket",
    template: "%s | El Amal Market — الأمل ماركت",
  },
  description:
    "Shop Egypt's favorite supermarket brands—Juhayna, El Doha, El Arosa, Regina, Persil, and fresh produce—at everyday EGP prices with fast doorstep delivery.",
  icons: {
    icon: [{ url: "/api/favicon", type: "image/jpeg" }],
    shortcut: [{ url: "/api/favicon", type: "image/jpeg" }],
    apple: [{ url: "/api/favicon", type: "image/jpeg" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${redHatText.variable} ${instrumentSans.variable} ${redHatMono.variable} ${cairo.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-page text-ink">
        <AppProviders>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to main content
          </a>
          <Header />
          <main
            id="main-content"
            style={{ viewTransitionName: "main-content" }}
            className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
          >
            {children}
          </main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
