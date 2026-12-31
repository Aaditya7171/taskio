const PATTERNS = {
  TEXT: /^[a-zA-Z0-9\s.,!?'"()-]+$/,
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
  USERNAME: /^[a-zA-Z0-9._-]{3,30}$/,
  NUMERIC: /^[0-9]+$/,
  DATE: /^\d{4}-\d{2}-\d{2}$/,
  URL: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/
};

export const sanitizeText = (input: string): string => {
  if (!input) return '';

  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .replace(/\\/g, '&#x5C;')
    .replace(/`/g, '&#96;');
};

export const validateInput = (
  input: string,
  type: keyof typeof PATTERNS
): boolean => {
  if (!input) return false;
  return PATTERNS[type].test(input);
};

export const validateEmail = (email: string): boolean => {
  return validateInput(email, 'EMAIL');
};

export const validatePassword = (password: string): boolean => {
  return validateInput(password, 'PASSWORD');
};

export const generateCSRFToken = (): string => {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  );
};

export const storeCSRFToken = (token: string): void => {
  sessionStorage.setItem('csrf-token', token);
};

export const getCSRFToken = (): string | null => {
  return sessionStorage.getItem('csrf-token');
};
