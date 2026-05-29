export function normalizePhoneDigits(raw: string): string {
  return raw.trim().replace(/[\s()-]/g, "").replace(/\D/g, "");
}

export function phoneMatchesQuery(phone: string, query: string): boolean {
  const phoneDigits = normalizePhoneDigits(phone);
  const queryDigits = normalizePhoneDigits(query);
  if (!queryDigits) return false;
  return phoneDigits.includes(queryDigits);
}
