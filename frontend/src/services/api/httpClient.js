// The one and only Axios instance. Base URL comes from VITE_API_BASE_URL (never hard-coded elsewhere).
import axios from 'axios';
import { API_BASE_URL } from '../config';

export class ApiError extends Error {
  constructor(message, { status = null, details = null, cause = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.cause = cause;
  }
}

let errorHandler = null;
/** The UI registers a handler once (e.g. toast) so API failures are reported centrally. */
export const setApiErrorHandler = (fn) => { errorHandler = fn; };

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status ?? null;
    const serverMsg = err.response?.data?.message || err.response?.data?.error;
    const message = err.code === 'ERR_NETWORK' || !err.response
      ? 'Cannot reach the CareSphere backend. Check VITE_API_BASE_URL and that the server is running.'
      : serverMsg || `Request failed (HTTP ${status}).`;
    const apiError = new ApiError(message, { status, details: err.response?.data ?? null, cause: err });
    try { errorHandler?.(apiError); } catch { /* never let a handler break the promise chain */ }
    return Promise.reject(apiError);
  },
);
