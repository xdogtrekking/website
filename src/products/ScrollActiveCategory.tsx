"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

/** On a category URL, scroll the selected pill into the horizontal list. */
export function ScrollActiveCategory() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    const slug = pathname.match(/\/products\/categories\/([^/]+)\/?$/)?.[1];
    if (!slug) return;

    const section = document.getElementById("categories");
    const row = section?.querySelector<HTMLElement>("[data-category-row]");
    const active =
      section?.querySelector<HTMLElement>('[aria-current="page"]') ??
      section?.querySelector<HTMLElement>(`a[href*="/products/categories/${slug}/"]`);
    if (!row || !active) return;

    active.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" });
  }, [pathname]);

  return null;
}
