import { describe, expect, it } from 'vitest';

import {
  DEFAULT_API_BASE_PATH,
  isValidApiBasePath,
  joinApiUrl,
  normalizeApiBasePath,
} from './apiBaseUrl';

describe('API base path validation', () => {
  it('accepts in-site relative paths starting with a single slash', () => {
    expect(isValidApiBasePath('/api')).toBe(true);
    expect(isValidApiBasePath('/')).toBe(true);
    expect(isValidApiBasePath('/api/v2')).toBe(true);
    expect(isValidApiBasePath('/proxy/api')).toBe(true);
  });

  it('rejects unset, empty and non-string values', () => {
    expect(isValidApiBasePath(undefined)).toBe(false);
    expect(isValidApiBasePath(null)).toBe(false);
    expect(isValidApiBasePath('')).toBe(false);
    expect(isValidApiBasePath(123)).toBe(false);
    expect(isValidApiBasePath({ path: '/api' })).toBe(false);
    expect(isValidApiBasePath(['/api'])).toBe(false);
  });

  it('rejects hostname bearing and protocol-relative URLs', () => {
    expect(isValidApiBasePath('http://example.com/api')).toBe(false);
    expect(isValidApiBasePath('https://example.com/api')).toBe(false);
    expect(isValidApiBasePath('//example.com/api')).toBe(false);
    expect(isValidApiBasePath('http://localhost:5001/api')).toBe(false);
  });

  it('rejects paths with whitespace, backslashes, query strings or fragments', () => {
    expect(isValidApiBasePath('/api path')).toBe(false);
    expect(isValidApiBasePath('/api\n')).toBe(false);
    expect(isValidApiBasePath('/api\\path')).toBe(false);
    expect(isValidApiBasePath('/api?x=1')).toBe(false);
    expect(isValidApiBasePath('/api#frag')).toBe(false);
  });

  it('rejects paths that do not start with a slash', () => {
    expect(isValidApiBasePath('api')).toBe(false);
    expect(isValidApiBasePath(' relative')).toBe(false);
  });
});

describe('normalizeApiBasePath', () => {
  it('keeps valid build paths untouched', () => {
    expect(normalizeApiBasePath('/api')).toBe('/api');
    expect(normalizeApiBasePath('/custom-api')).toBe('/custom-api');
    expect(normalizeApiBasePath('/')).toBe('/');
  });

  it('falls back to the default for unset, empty or invalid values', () => {
    expect(normalizeApiBasePath(undefined)).toBe(DEFAULT_API_BASE_PATH);
    expect(normalizeApiBasePath('')).toBe(DEFAULT_API_BASE_PATH);
    expect(normalizeApiBasePath('http://example.com/api')).toBe(
      DEFAULT_API_BASE_PATH
    );
    expect(normalizeApiBasePath('//example.com/api')).toBe(
      DEFAULT_API_BASE_PATH
    );
  });
});

describe('joinApiUrl', () => {
  it('keeps exactly one slash at the junction and preserves suffixes', () => {
    expect(joinApiUrl('/api', '/logs/task/1/download?source=engine')).toBe(
      '/api/logs/task/1/download?source=engine'
    );
    expect(joinApiUrl('/api/', '/logs')).toBe('/api/logs');
    expect(joinApiUrl('/api///', 'logs')).toBe('/api/logs');
  });

  it('resolves paths from the site root when the base is "/"', () => {
    expect(joinApiUrl('/', '/auth/login')).toBe('/auth/login');
    expect(joinApiUrl('/', 'auth/login')).toBe('/auth/login');
  });

  it('preserves the request query string and fragment-like suffixes', () => {
    expect(
      joinApiUrl('/api', '/logs/task/1/download?source=engine&tail=10')
    ).toBe('/api/logs/task/1/download?source=engine&tail=10');
  });

  it('normalizes an invalid base back to the default before joining', () => {
    expect(joinApiUrl('http://evil.example/api', '/ping')).toBe('/api/ping');
    expect(joinApiUrl('', '/ping')).toBe('/api/ping');
  });
});
