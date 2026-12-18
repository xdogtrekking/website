/** Brand, contact, and nav. Do not hardcode these in components. */
const shopPhoneDigits = "919945555897";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix a public-file path with the GitHub Pages base path when the build sets one. */
export function withBasePath(path: string): string {
  return `${basePath}${path}`;
}

export const siteConfig = {
  brand: {
    name: "XDog Trekking",
    shortName: "Outdoor Gear",
    tagline: "Gear for the trail, ready when you are",
    /** Traced from public/brand/xdog-logo.png. */
    logo: "/brand/logo.svg",
    /** Ink and teal sampled from that logo. Same teal as the accent token. */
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
  nav: [
    { label: "Rent", href: "/#categories" },
    { label: "Buy", href: "/category/buy/" },
    { label: "Guides", href: "/guides/" },
    { label: "Contact", href: "/contact/" },
  ],
} as const;
