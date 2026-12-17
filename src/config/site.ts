/** Brand, contact, and nav. Do not hardcode these in components. */
const shopPhoneDigits = "919945555897";

export const siteConfig = {
  brand: {
    name: "XDog Trekking",
    shortName: "XD Outdoor Gears",
    tagline: "Gear for the trail, ready when you are",
  },
  contact: {
    phoneDisplay: "+91 99455 55897",
    phoneTel: `+${shopPhoneDigits}`,
    email: "hello@xdogtrekking.com",
    addressLines: ["XDog Trekking", "Address TBD — set in site config", "India"],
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
