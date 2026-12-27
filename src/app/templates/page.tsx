import type { Metadata, Viewport } from "next";
import { LanguageProvider } from "@/components/LanguageProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TemplateGallery from "@/components/TemplateGallery";
import { siteContent } from "@/lib/content";

const pageUrl = "https://skup.ge/templates/";
const title = "მზა საიტები და ფასები | SKUP Studio";
const description =
  "აირჩიეთ მზა საიტი თქვენი საქმისთვის: სალონი, რესტორანი, კლინიკა, ონლაინ მაღაზია და სხვა. გახსენით ცოცხლად და ნახეთ ფასი.";
const image = {
  url: "/og-templates.jpg",
  width: 1200,
  height: 630,
  alt: "SKUP Studio, მზა საიტები",
};

export const viewport: Viewport = { themeColor: "#f8f8f9", colorScheme: "light" };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  openGraph: {
    type: "website",
    url: pageUrl,
    siteName: siteContent.nav.brand,
    title,
    description,
    locale: "ka_GE",
    images: [image],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [image.url],
  },
};

export default function TemplatesPage() {
  return (
    <LanguageProvider locale="ka">
      <div className="light-page flex flex-1 flex-col bg-bg text-fg">
        <Header home={false} />
        <main className="flex-1">
          <TemplateGallery />
        </main>
        <Footer home={false} />
      </div>
    </LanguageProvider>
  );
}
