import {
  DEFAULT_API_BASE_PATH,
  isValidApiBasePath,
  joinApiUrl,
} from './apiBaseUrl';

export { joinApiUrl };

export type RuntimeConfig = {
  VITE_API_BASE_URL?: unknown;
  VITE_LDAP_ENABLED?: string | boolean;
  VITE_PERSIST_ACCESS_TOKEN?: string | boolean;
  VITE_SLS_ENABLED?: string | boolean;
};

const normalizeEnvFlag = (value?: string | boolean): boolean => {
  if (typeof value === 'boolean') {
    return value;
  }
  const normalized = (value || '').toLowerCase().trim();
  return ['true', '1', 'yes', 'on'].includes(normalized);
};

const readRuntimeConfig = (): RuntimeConfig => {
  if (typeof window === 'undefined') {
    return {};
  }
  return window.RUNTIME_CONFIG || {};
};

/**
 * Resolves the API base path on every call so that a freshly reloaded
 * /env.js takes effect without a page refresh.
 *
 * Only a valid in-site relative path from the runtime config is honored. A
 * missing field, empty string, non-string value or invalid path all fall back
 * to the path baked into this build (which itself is validated at build time).
 */
export const getApiBaseUrl = (): string => {
  const runtimeValue = readRuntimeConfig().VITE_API_BASE_URL;
  if (isValidApiBasePath(runtimeValue)) {
    return runtimeValue;
  }
  // The build default is sanitized at build time (hostname URLs never reach a
  // production bundle); the dev server may legitimately use a host address, so
  // the in-site validation above only guards the runtime override.
  const buildDefault = import.meta.env.VITE_API_BASE_URL;
  return typeof buildDefault === 'string' &&
    buildDefault.length > 0 &&
    buildDefault !== 'undefined'
    ? buildDefault
    : DEFAULT_API_BASE_PATH;
};

export const getLdapEnabled = (): boolean =>
  normalizeEnvFlag(
    readRuntimeConfig().VITE_LDAP_ENABLED ??
      import.meta.env.VITE_LDAP_ENABLED ??
      'false'
  );

export const getPersistAccessToken = (): boolean =>
  normalizeEnvFlag(
    readRuntimeConfig().VITE_PERSIST_ACCESS_TOKEN ??
      import.meta.env.VITE_PERSIST_ACCESS_TOKEN ??
      'true'
  );

export const getSlsEnabled = (): boolean =>
  normalizeEnvFlag(
    readRuntimeConfig().VITE_SLS_ENABLED ??
      import.meta.env.VITE_SLS_ENABLED ??
      'true'
  );
