export function isEmailIdentifier(value: string): boolean {
  return value.trim().includes("@");
}

export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function looksLikePhone(value: string): boolean {
  const raw = value.trim();
  const digits = raw.replace(/\D/g, "");
  return (
    (raw.startsWith("+") && digits.length >= 8 && digits.length <= 15) ||
    digits.length === 10 ||
    (digits.length === 11 && digits.startsWith("1"))
  );
}

export function normalizeIdentifier(value: string): string {
  const trimmed = value.trim();
  return isEmailIdentifier(trimmed) ? trimmed.toLowerCase() : trimmed;
}

export function validateIdentifier(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address or phone number";
  if (isEmailIdentifier(trimmed)) {
    return looksLikeEmail(trimmed) ? undefined : "Enter a valid email address";
  }
  return looksLikePhone(trimmed) ? undefined : "Enter a valid phone number";
}

export function validatePasswordStrength(value: string): string | undefined {
  if (!value) return "Password is required";
  if (value.length < 8) return "Use at least 8 characters";
  if (!/[a-z]/.test(value)) return "Add a lowercase letter";
  if (!/[A-Z]/.test(value)) return "Add an uppercase letter";
  if (!/[0-9]/.test(value)) return "Add a number";
  if (value.length > 128) return "Use 128 characters or fewer";
  return undefined;
}

export function cleanApiError(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  return error.message.replace(/^Request failed \(\d+ [^)]+\): /, "") || fallback;
}
