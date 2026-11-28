// The access token lives in an httpOnly cookie set by the backend
// (POST /auth/cookie/login). JavaScript can't read it, so an XSS bug can't
// steal it. The only browser-side data we keep is chat history under
// `rag.*`, and that is wiped on sign-out and on 401.

const STORAGE_PREFIX = "rag.";

/** Remove every `rag.*` localStorage entry, including chat history and keys
 *  left over from the old token-in-localStorage setup. */
export function clearLocalData(): void {
  if (typeof window === "undefined") return;
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) keys.push(key);
  }
  keys.forEach((key) => window.localStorage.removeItem(key));
}
