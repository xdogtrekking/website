/** Brand, contact, and nav. Do not hardcode these in components. */
const shopPhoneDigits = "919945555897";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const origin = process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "http://localhost:3000";

/** Prefix a public-file path with the GitHub Pages base path when the build sets one. */
export function withBasePath(path: string): string {
  return `${basePath}${path}`;
}

/** Absolute storefront URL for Open Graph tags. Crawlers need the full origin. */
export function absoluteUrl(path: string): string {
  const normalised = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${basePath}${normalised}`;
}

export const siteConfig = {
  origin,
  brand: {
    name: "XDog Trekking",
    shortName: "Outdoor Gear",
    footerName: "Outdoor Gears",
    tagline: "Gear for the trail, ready when you are",
    /** Deep Slate and Glacier Teal from the brand spec. */
    ink: "#131b1c",
    teal: "#0e6f73",
  },
  icons: {
    favicon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
    pwa192: "/icons/icon-192.png",
    pwa512: "/icons/icon-512.png",
  },
  contact: {
    phoneDisplay: "+91 99455 55897",
    phoneTel: `+${shopPhoneDigits}`,
    email: "hello@xdogtrekking.com",
    addressLines: ["XDog Trekking", "India"],
    /** wa.me allows digits only. Same shop number as phoneTel, with no spaces. */
    whatsappE164: shopPhoneDigits,
  },
  /** Shop office hours. Delivery and pickup clocks use this zone; UI labels omit the zone name. */
  officeHours: {
    open: "09:00",
    close: "22:00",
    timeZone: "Asia/Kolkata",
  },
  nav: [
    { label: "Rent", href: "/#categories" },
    { label: "Buy", href: "/products/" },
    { label: "Guides", href: "/guides/" },
    { label: "Contact", href: "/contact/" },
  ],
} as const;
