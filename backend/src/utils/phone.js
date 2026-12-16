// Normalises a phone number to E.164-style: "+" + country code + number, digits only.
// "+91 98765-43210" -> "+919876543210". Empty input is allowed (phone is optional).
export function normalizePhone(input) {
  if (input === undefined || input === null) return { ok: true, value: '' }
  const raw = String(input).trim()
  if (!raw) return { ok: true, value: '' }

  const cleaned = raw.replace(/[\s\-().]/g, '')
  if (!/^\+[1-9]\d{6,14}$/.test(cleaned)) {
    return {
      ok: false,
      message: 'Enter a valid phone number with country code, e.g. +91 98765 43210'
    }
  }
  return { ok: true, value: cleaned }
}