// Single place that reads Vite environment variables.
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

/** "local" (default) keeps everything in LocalStorage. "api" routes through Axios to the future backend. */
export const DATA_MODE = String(env.VITE_DATA_MODE || 'local').toLowerCase() === 'api' ? 'api' : 'local';
export const API_BASE_URL = env.VITE_API_BASE_URL || 'http://localhost:8080/api';
export const APP_VERSION = '1.0.0';
