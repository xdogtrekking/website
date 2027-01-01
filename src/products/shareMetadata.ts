import type { Metadata } from "next";
import type { GearCollection, Product, ProductPhoto } from "@/config/catalog";
import { absoluteUrl, siteConfig } from "@/config/site";

/** WhatsApp/Facebook share card: 1200×630 JPEG, no alpha. */
export function appLogoShareUrl(): string {
  return absoluteUrl("/brand/xdog-og.jpg");
}

type ShareInput = {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string;
};

export function shareMetadata({ title, description, path, image, imageAlt, imageWidth, imageHeight, imageType }: ShareInput): Metadata {
  const url = absoluteUrl(path);
  const images = image
    ? [
        {
          url: image,
          alt: imageAlt ?? title,
          ...(imageWidth ? { width: imageWidth } : {}),
          ...(imageHeight ? { height: imageHeight } : {}),
          ...(imageType ? { type: imageType } : {}),
        },
      ]
    : undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: siteConfig.brand.name,
      images,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

/** Landing, category, and tag pages always share the app logo. */
export function logoShareMetadata(title: string, description: string, path: string): Metadata {
  return shareMetadata({
    title,
    description,
    path,
    image: appLogoShareUrl(),
    imageAlt: siteConfig.brand.name,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: "image/jpeg",
  });
}

/** Stored share image when the record has one, otherwise the first photo url. */
export function storedOrFirstPhotoShareUrl(ogImageUrl: string | undefined, photos: ProductPhoto[] | undefined): string | undefined {
  if (ogImageUrl) return ogImageUrl;
  const photo = photos?.[0];
  return photo?.url || undefined;
}

export function productShareUrl(product: Product): string | undefined {
  return storedOrFirstPhotoShareUrl(product.ogImageUrl, product.photos);
}

/** Collections share only when the record already has a share image or a photo. */
export function collectionShareUrl(collection: GearCollection): string | undefined {
  return storedOrFirstPhotoShareUrl(collection.ogImageUrl, collection.photos);
}
