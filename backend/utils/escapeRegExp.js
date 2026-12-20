// Escape user-supplied input before using it inside a RegExp to prevent
// ReDoS / regex-injection issues.
const escapeRegExp = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default escapeRegExp;
