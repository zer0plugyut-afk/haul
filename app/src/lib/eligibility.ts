const KEY = "haul-eligibility";

export function isEligible(): boolean {
  try {
    return localStorage.getItem(KEY) === "non-us";
  } catch {
    return false;
  }
}

export function setEligible(ok: boolean) {
  try {
    if (ok) localStorage.setItem(KEY, "non-us");
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
