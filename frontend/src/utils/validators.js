// Reusable validation primitives. Domain services build on these; components never
// re-implement validation rules.
import { isRealDate } from './format';

export class ValidationError extends Error {
  /** @param {string} message summary shown to the user  @param {Record<string,string>} errors field -> message */
  constructor(message, errors = {}) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export const isBlank = (v) => v == null || String(v).trim() === '';
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());
export const isPhone = (v) => {
  const s = String(v).trim();
  const digits = s.replace(/\D/g, '');
  return /^\+?[0-9\s\-()]+$/.test(s) && digits.length >= 7 && digits.length <= 15;
};
export const isNumeric = (v) => v !== '' && v != null && Number.isFinite(Number(v));
export const isInt = (v) => isNumeric(v) && Number.isInteger(Number(v));

/** Fluent collector that gathers field errors, then throws one ValidationError. */
export function checker() {
  const errors = {};
  const api = {
    errors,
    fail(field, message) { if (!errors[field]) errors[field] = message; return api; },
    required(field, value, label) { if (isBlank(value)) api.fail(field, `${label} is required.`); return api; },
    email(field, value, label = 'Email') { if (!isBlank(value) && !isEmail(value)) api.fail(field, `${label} must be a valid email address.`); return api; },
    phone(field, value, label = 'Phone') { if (!isBlank(value) && !isPhone(value)) api.fail(field, `${label} must be a valid phone number (7–15 digits).`); return api; },
    date(field, value, label) { if (!isBlank(value) && !isRealDate(String(value).slice(0, 10))) api.fail(field, `${label} must be a valid date.`); return api; },
    number(field, value, label, { min = -Infinity, max = Infinity, int = false } = {}) {
      if (!isNumeric(value)) api.fail(field, `${label} must be a number.`);
      else if (int && !Number.isInteger(Number(value))) api.fail(field, `${label} must be a whole number.`);
      else if (Number(value) < min) api.fail(field, `${label} must be ${min === 0 ? 'zero or more' : `at least ${min}`}.`);
      else if (Number(value) > max) api.fail(field, `${label} must be at most ${max}.`);
      return api;
    },
    oneOf(field, value, list, label) { if (!list.includes(value)) api.fail(field, `${label} must be one of: ${list.join(', ')}.`); return api; },
    get valid() { return Object.keys(errors).length === 0; },
    throwIfInvalid(message = 'Please fix the highlighted fields and try again.') {
      if (Object.keys(errors).length) throw new ValidationError(message, { ...errors });
    },
  };
  return api;
}

/** Throw a single-message validation error (business-rule violation, not tied to one field). */
export const reject = (message, errors = {}) => { throw new ValidationError(message, errors); };
