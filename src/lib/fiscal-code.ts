/** Codice fiscale italiano: pulizia e controllo dell'ultimo carattere (quello di controllo). */

const ODD: Record<string, number> = {
  0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21,
  A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18,
  N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23,
};

const even = (c: string) => (/\d/.test(c) ? Number(c) : c.charCodeAt(0) - 65);

/** Maiuscolo e senza spazi, come si salva. */
export function cleanFiscalCode(value: string): string {
  return value.replace(/\s+/g, "").toUpperCase();
}

/** Vero se ha la forma giusta e il carattere di controllo torna (accetta anche i codici "omocodici"). */
export function isValidFiscalCode(cf: string): boolean {
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) sum += i % 2 === 0 ? ODD[cf[i]] : even(cf[i]);
  return String.fromCharCode(65 + (sum % 26)) === cf[15];
}
