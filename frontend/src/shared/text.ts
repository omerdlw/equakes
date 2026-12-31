/** Upper-cases without accents, so "Iğdır" and "IGDIR" match. */
export function foldTurkish(text: string): string {
  return text
    .replace(/İ/g, "I")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase();
}
