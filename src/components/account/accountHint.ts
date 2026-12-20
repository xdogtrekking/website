/** Last resolved sign-in, read before first paint so a refresh can show Profile without waiting for Firebase. */
export const ACCOUNT_HINT_KEY = "xdog.account";

export const ACCOUNT_HINT_SCRIPT = `try{document.documentElement.dataset.account=localStorage.getItem("${ACCOUNT_HINT_KEY}")==="in"?"in":"out"}catch(e){}`;

export function writeAccountHint(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(ACCOUNT_HINT_KEY, "in");
    else localStorage.removeItem(ACCOUNT_HINT_KEY);
    document.documentElement.dataset.account = signedIn ? "in" : "out";
  } catch {
    // Storage can be blocked. The header then follows the live auth check.
  }
}
