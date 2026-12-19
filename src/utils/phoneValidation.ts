// Check formatting only. Keep common extensions separate from the number's digit count.
export function isValidPhone(value: string, options: { optional?: boolean } = {}) {
  const trimmed = value.trim();
  if (!trimmed) return Boolean(options.optional);
  const number = trimmed.replace(/\s*(?:ext\.?|x|#)\s*\d+$/i, '');
  if (!/^\+?[\d\s().-]+$/.test(number)) return false;

  const digits = number.replace(/\D/g, '');
  if (number.startsWith('+')) return /^[1-9]\d{7,14}$/.test(digits);
  // Optional contact fields also accept local numbers. A callback requires an area code.
  if (options.optional) return digits.length >= 7 && digits.length <= 15;
  return digits.length === 10 || (digits.length === 11 && digits.startsWith('1'));
}
