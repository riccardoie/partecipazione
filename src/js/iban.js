/** IBAN helpers, shared by the page and the build (see vite.config.js). */

export const compactIban = (iban) => iban.replace(/\s+/g, '').toUpperCase();

/** In groups of four, as printed on bank statements. */
export const formatIban = (iban) => compactIban(iban).replace(/(.{4})(?=.)/g, '$1 ');

/** Checks the control digits, which catch practically every typing mistake. */
export function isValidIban(iban) {
  const s = compactIban(iban);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const digits = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  return BigInt(digits) % 97n === 1n;
}
