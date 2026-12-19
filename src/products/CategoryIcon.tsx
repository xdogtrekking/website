import { docsIconGlyphs, isDocsIconName, type DocsIconName } from "./docsIconGlyphs";

/** Admin stores no icon when the category uses this default. */
export const DEFAULT_CATEGORY_ICON: DocsIconName = "package";

/** Stored category icon id when it matches a docs icon filename, otherwise the default package icon. */
export function categoryIconName(icon: string | undefined): DocsIconName {
  const value = icon?.trim() ?? "";
  if (value && isDocsIconName(value)) return value;
  return DEFAULT_CATEGORY_ICON;
}

export function CategoryIcon({ name, size = 22 }: { name: DocsIconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: docsIconGlyphs[name] }}
    />
  );
}
