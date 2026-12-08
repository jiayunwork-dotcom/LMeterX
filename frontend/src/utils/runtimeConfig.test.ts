import { beforeEach, describe, expect, it, vi } from 'vitest';

const setRuntimeConfig = (config: unknown) => {
  vi.stubGlobal('window', { RUNTIME_CONFIG: config });
};

const loadRuntimeConfig = () => import('./runtimeConfig');

describe('runtime API base URL resolution', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('falls back to the build default without a runtime config', async () => {
    vi.stubGlobal('window', {});
    const { getApiBaseUrl } = await loadRuntimeConfig();

    expect(getApiBaseUrl()).toBe('/api');
  });

  it('uses a valid in-site path provided by the latest /env.js', async () => {
    setRuntimeConfig({ VITE_API_BASE_URL: '/gateway/api' });
    const { getApiBaseUrl } = await loadRuntimeConfig();

    expect(getApiBaseUrl()).toBe('/gateway/api');
  });

  it('picks up a reloaded /env.js without a page refresh', async () => {
    setRuntimeConfig({ VITE_API_BASE_URL: '/first-api' });
    const { getApiBaseUrl } = await loadRuntimeConfig();

    expect(getApiBaseUrl()).toBe('/first-api');

    // Simulate reloading /env.js with a new in-site path on the same page.
    setRuntimeConfig({ VITE_API_BASE_URL: '/second-api' });
    expect(getApiBaseUrl()).toBe('/second-api');

    // Reloading again with the site root is honored as well.
    setRuntimeConfig({ VITE_API_BASE_URL: '/' });
    expect(getApiBaseUrl()).toBe('/');
  });

  it('falls back to the build default when the field is missing or empty', async () => {
    setRuntimeConfig({ VITE_LDAP_ENABLED: true });
    const moduleA = await loadRuntimeConfig();
    expect(moduleA.getApiBaseUrl()).toBe('/api');

    setRuntimeConfig({ VITE_API_BASE_URL: '' });
    expect(moduleA.getApiBaseUrl()).toBe('/api');
  });

  it('rejects non-string runtime values and keeps the build default', async () => {
    setRuntimeConfig({ VITE_API_BASE_URL: 12345 });
    const moduleA = await loadRuntimeConfig();
    expect(moduleA.getApiBaseUrl()).toBe('/api');

    setRuntimeConfig({ VITE_API_BASE_URL: ['/api'] });
    expect(moduleA.getApiBaseUrl()).toBe('/api');

    setRuntimeConfig({ VITE_API_BASE_URL: null });
    expect(moduleA.getApiBaseUrl()).toBe('/api');
  });

  it('rejects hostname bearing or otherwise invalid runtime paths', async () => {
    const invalidValues = [
      'http://example.com/api',
      'https://localhost:5001/api',
      '//example.com/api',
      '/api?x=1',
      '/api#fragment',
      '/api\\path',
      '/api path',
      'api',
    ];
    const { getApiBaseUrl } = await loadRuntimeConfig();

    invalidValues.forEach(invalid => {
      setRuntimeConfig({ VITE_API_BASE_URL: invalid });
      expect(getApiBaseUrl(), `value ${JSON.stringify(invalid)}`).toBe('/api');
    });
  });

  it('keeps working when window or RUNTIME_CONFIG is unavailable', async () => {
    vi.unstubAllGlobals();
    const { getApiBaseUrl } = await loadRuntimeConfig();

    expect(getApiBaseUrl()).toBe('/api');
  });
});
