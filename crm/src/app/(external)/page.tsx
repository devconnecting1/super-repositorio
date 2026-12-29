import type { Metadata } from "next";

import { Separator } from "@/components/ui/separator";
import { APP_CONFIG } from "@/config/app-config";

import { Closing } from "./_components/closing";
import { Footer } from "./_components/footer";
import { HowItWorks } from "./_components/how-it-works";
import { Intro } from "./_components/intro";
import { LandingHeader } from "./_components/landing-header";
import { PhonePanel } from "./_components/phone-panel";
import { Showcase } from "./_components/showcase";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: { absolute: APP_CONFIG.meta.title },
  description: APP_CONFIG.meta.description,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: APP_CONFIG.name,
    locale: "pt_BR",
    url: "/",
    title: APP_CONFIG.meta.title,
    description: APP_CONFIG.meta.description,
  },
};

export default function Home() {
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${APP_CONFIG.url}/#website`,
        name: APP_CONFIG.name,
        description: APP_CONFIG.meta.description,
        url: new URL("/", APP_CONFIG.url).href,
        inLanguage: "pt-BR",
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${APP_CONFIG.url}/#app`,
        name: APP_CONFIG.name,
        description: APP_CONFIG.meta.description,
        url: new URL("/", APP_CONFIG.url).href,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        isPartOf: { "@id": `${APP_CONFIG.url}/#website` },
        author: {
          "@type": "Person",
          name: "Matheus Moraes",
          url: "https://host-matheus-moraes.vercel.app",
        },
      },
    ],
  };

  // Keeps landing-page colors independent from saved dashboard theme presets.
  return (
    <main className={`${styles.landing} bg-background text-foreground min-h-screen`} data-landing-page>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD uses app configuration with HTML-sensitive characters escaped.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 md:p-8">
        <LandingHeader />
        <Intro />
        <Showcase phonePanel={<PhonePanel />} />
        <Separator />
        <HowItWorks />
        <Separator />
        <Closing />
        <Separator />
        <Footer />
      </div>
    </main>
  );
}
