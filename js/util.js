export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function tickActive(p) {
  const exp = p?.blueTickExpiry?.toDate?.();
  return p?.blueTick === true && !!exp && exp > new Date();
}
export const fmtDate = (t) => t?.toDate ? t.toDate().toLocaleDateString() : "";
export const safeUrl = (u) => /^https?:\/\//i.test(u || "") ? u : "#";
