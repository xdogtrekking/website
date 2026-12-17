import type { Metadata } from "next";
import { CustomerSession } from "@/components/CustomerSession";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { siteConfig } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: siteConfig.brand.name,
    template: `%s · ${siteConfig.brand.name}`,
  },
  description: siteConfig.brand.tagline,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <CustomerSession>
          <Header />
          <main>{children}</main>
          <Footer />
        </CustomerSession>
      </body>
    </html>
  );
}
