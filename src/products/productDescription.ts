const ALLOWED_TAGS = new Set(["h1", "h2", "h3", "p", "ul", "ol", "li", "strong", "em", "br"]);
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "noscript", "template"]);

/** True when the stored description contains an HTML tag. */
export function descriptionHasHtml(value: string): boolean {
  return /<\/?[a-z][a-z0-9]*\b[^>]*>/i.test(value);
}

function escapeText(value: string): string {
  return decodeBasicEntities(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function decodeBasicEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

/**
 * Keep only h1, h2, h3, p, ul, ol, li, strong, em, and br.
 * Other tags are removed. Script and style contents are removed.
 * Attributes are removed.
 */
export function sanitizeDescriptionHtml(html: string): string {
  const input = html.replace(/<!--[\s\S]*?-->/g, "");
  let out = "";
  let index = 0;
  const dropStack: string[] = [];

  while (index < input.length) {
    const start = input.indexOf("<", index);
    if (start === -1) {
      if (dropStack.length === 0) out += escapeText(input.slice(index));
      break;
    }
    if (start > index && dropStack.length === 0) out += escapeText(input.slice(index, start));
    const end = input.indexOf(">", start + 1);
    if (end === -1) {
      if (dropStack.length === 0) out += escapeText(input.slice(start));
      break;
    }
    const raw = input.slice(start + 1, end).trim();
    const closing = raw.startsWith("/");
    const nameMatch = raw.match(/^\/?\s*([a-z][a-z0-9]*)/i);
    const name = nameMatch?.[1]?.toLowerCase() ?? "";
    index = end + 1;
    if (!name) continue;

    if (DROP_WITH_CONTENT.has(name)) {
      if (closing) {
        const open = dropStack.lastIndexOf(name);
        if (open >= 0) dropStack.splice(open, 1);
      } else if (!raw.endsWith("/")) {
        dropStack.push(name);
      }
      continue;
    }
    if (dropStack.length > 0) continue;
    if (!ALLOWED_TAGS.has(name)) continue;
    if (name === "br") {
      if (!closing) out += "<br>";
      continue;
    }
    out += closing ? `</${name}>` : `<${name}>`;
  }
  return out;
}

/**
 * Drop the stored rental-price ladder from the product page description.
 * The section runs from a Rental Prices heading to the next heading.
 */
export function withoutRentalPriceList(value: string): string {
  const withoutSection = descriptionHasHtml(value)
    ? value.replace(/<h2>\s*Rental Prices\s*<\/h2>[\s\S]*?(?=<h[1-3]>|$)/gi, "")
    : value.replace(/(?:^|\n)Rental Prices\n[\s\S]*?(?=\n[^\n]+\n|$)/, "\n");
  if (descriptionHasHtml(withoutSection)) {
    return withoutSection
      .replace(/<li>(?:(?!<\/li>)[\s\S])*?\b\d+-day\b(?:(?!<\/li>)[\s\S])*?<\/li>/gi, "")
      .replace(/<p>(?:(?!<\/p>)[\s\S])*?\b\d+-day\b(?:(?!<\/p>)[\s\S])*?<\/p>/gi, "")
      .trim();
  }
  return withoutSection
    .split("\n")
    .filter((line) => !/\b\d+-day\b/.test(line))
    .join("\n")
    .trim();
}

/** Plain text for metadata and for descriptions that have no HTML tags. */
export function descriptionPlainText(value: string): string {
  const source = descriptionHasHtml(value) ? sanitizeDescriptionHtml(value) : value;
  return decodeBasicEntities(source.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|h1|h2|h3|li)>/gi, "\n").replace(/<[^>]+>/g, ""))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
