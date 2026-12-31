export const PRODUCT_GRID_VIEW_KEY = "xdog.productGridView";

export const PRODUCT_GRID_VIEWS = ["big", "square", "list"] as const;

export type ProductGridView = (typeof PRODUCT_GRID_VIEWS)[number];

/** Default is square (two 1:1 photos on the 375px phone). */
export const DEFAULT_PRODUCT_GRID_VIEW: ProductGridView = "square";

export function parseProductGridView(value: unknown): ProductGridView {
  return value === "big" || value === "square" || value === "list" ? value : DEFAULT_PRODUCT_GRID_VIEW;
}

export function readStoredProductGridView(): ProductGridView {
  if (typeof window === "undefined") return DEFAULT_PRODUCT_GRID_VIEW;
  try {
    return parseProductGridView(localStorage.getItem(PRODUCT_GRID_VIEW_KEY));
  } catch {
    return DEFAULT_PRODUCT_GRID_VIEW;
  }
}

export function writeStoredProductGridView(view: ProductGridView) {
  try {
    localStorage.setItem(PRODUCT_GRID_VIEW_KEY, view);
    document.documentElement.dataset.productGridView = view;
  } catch {
    document.documentElement.dataset.productGridView = view;
  }
}

/** First paint uses the stored view so listing grids do not flash to big cards. */
export const PRODUCT_GRID_VIEW_SCRIPT = `try{var k=${JSON.stringify(PRODUCT_GRID_VIEW_KEY)};var v=localStorage.getItem(k);document.documentElement.dataset.productGridView=v==="big"||v==="square"||v==="list"?v:${JSON.stringify(DEFAULT_PRODUCT_GRID_VIEW)}}catch(e){document.documentElement.dataset.productGridView=${JSON.stringify(DEFAULT_PRODUCT_GRID_VIEW)}}`;
