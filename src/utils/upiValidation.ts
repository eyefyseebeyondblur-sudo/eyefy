export type UpiValidationResult =
  | { valid: true; normalizedId: string }
  | { valid: false; error: string };

const LABEL_PREFIX_REGEX =
  /^(?:UPI\s*(?:TRANSACTION\s*)?(?:ID|REF(?:ERENCE)?|UTR)?|UTR|TXN\s*(?:ID|NO\.?)?|TRANSACTION\s*(?:ID|REF(?:ERENCE)?|NO\.?)?|REF(?:ERENCE)?\s*(?:ID|NO\.?)?)\s*[:#-]+\s*/i;

export const UPI_VALIDATION_ERROR_MESSAGE =
  'Please enter valid Transaction ID digits or your special access code.';

export function normalizeUpiTransactionId(rawId: string): string {
  const withoutLabel = rawId.trim().replace(LABEL_PREFIX_REGEX, '');
  return withoutLabel.trim().replace(/[\s-]+/g, '').toUpperCase();
}

export function isValidUpiTransactionId(rawId: string): boolean {
  const id = normalizeUpiTransactionId(rawId);
  if (!id) return false;

  // Accept any numeric digits with no digit-count limit
  if (/^\d+$/.test(id)) {
    return true;
  }

  // Accept alphanumeric UPI references containing at least one digit (any length)
  if (/^(?=.*\d)[A-Z0-9_./]+$/.test(id)) {
    return true;
  }

  // Accept digit-free Google Pay Transaction ID format (e.g. CICAgKDIjMLXgAE)
  if (/^CICAG[A-Z0-9_]+$/.test(id)) {
    return true;
  }

  return false;
}

export function validateUpiTransactionReference(rawId: string): UpiValidationResult {
  const normalizedId = normalizeUpiTransactionId(rawId);
  if (!normalizedId) {
    return {
      valid: false,
      error: 'Please enter Transaction ID digits or your special access code.',
    };
  }

  if (!isValidUpiTransactionId(normalizedId)) {
    return {
      valid: false,
      error: UPI_VALIDATION_ERROR_MESSAGE,
    };
  }

  return { valid: true, normalizedId };
}
