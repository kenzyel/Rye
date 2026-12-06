import { AppError } from '../core/error-handler.js';

/**
 * Strip ASCII control characters (except newlines/tabs) and enforce max length.
 * @param {string} input
 * @param {number} [maxLength=4000]
 * @returns {string}
 */
export function sanitizeTextInput(input, maxLength = 4000) {
  const cleaned = String(input ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();

  if (cleaned.length > maxLength) {
    throw new AppError(`Input melebihi batas ${maxLength} karakter.`, {
      code: 'INPUT_TOO_LONG',
      userMessage: `Teks terlalu panjang (maksimal ${maxLength} karakter).`,
    });
  }
  return cleaned;
}

/**
 * Validate and normalize a WhatsApp phone number (10-15 digits).
 * @param {string} raw
 * @returns {string}
 */
export function validatePhoneNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw new AppError(`Nomor telepon tidak valid: ${digits}`, {
      code: 'INVALID_PHONE',
      userMessage: 'Nomor WhatsApp harus terdiri dari 8 hingga 15 digit.',
    });
  }
  return digits;
}
