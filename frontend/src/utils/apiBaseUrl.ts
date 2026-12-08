/**
 * @file apiBaseUrl.ts
 * @description Validation and joining helpers for the API base path.
 *
 * A usable API base path is an in-site relative path: it starts with a single
 * "/", contains no whitespace, backslash, query string or fragment. Hostname
 * bearing absolute URLs (e.g. "http://host/api") are rejected so that no host
 * can be baked into the production bundle or used as a runtime override.
 */

export const DEFAULT_API_BASE_PATH = '/api';

/**
 * Returns true when `value` is an in-site relative API path such as "/api" or
 * "/". Absolute URLs, protocol-relative URLs and paths containing a query,
 * fragment, backslash or whitespace are rejected.
 */
export const isValidApiBasePath = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length === 0) {
    return false;
  }
  if (!value.startsWith('/') || value.startsWith('//')) {
    return false;
  }
  // No query string, fragment, backslashes or any whitespace.
  return !/[?#\\\s]/.test(value);
};

/**
 * Normalizes a build-time API base path. Anything unset, empty or invalid
 * falls back to the default in-site path.
 */
export const normalizeApiBasePath = (value: unknown): string =>
  isValidApiBasePath(value) ? value : DEFAULT_API_BASE_PATH;

/**
 * Joins an API base path with a request path, keeping exactly one slash at the
 * junction. When the base is "/" the path is resolved from the site root. The
 * request path keeps its own suffix and query string untouched.
 */
export const joinApiUrl = (basePath: string, requestPath: string): string => {
  const base = normalizeApiBasePath(basePath);
  const trimmedBase = base.replace(/\/+$/, '');
  const normalizedPath = requestPath.startsWith('/')
    ? requestPath
    : `/${requestPath}`;
  return `${trimmedBase}${normalizedPath}`;
};
