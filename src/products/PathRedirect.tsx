"use client";

import { useEffect } from "react";
import { withBasePath } from "@/config/site";

/** Static export cannot emit HTTP redirects, so the old path sends the browser to the new one. */
export function PathRedirect({ href }: { href: string }) {
  const target = withBasePath(href);

  useEffect(() => {
    window.location.replace(target);
  }, [target]);

  return (
    <p>
      <a href={target}>Continue</a>
    </p>
  );
}
