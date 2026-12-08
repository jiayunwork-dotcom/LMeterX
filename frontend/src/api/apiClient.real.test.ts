import { beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';

vi.mock('../utils/auth', () => ({ getToken: () => null }));
vi.mock('../utils/sessionExpired', () => ({
  handleUnauthorized: vi.fn(),
  handleUnauthorizedError: vi.fn(() => false),
  waitForLoginRedirect: vi.fn(() => new Promise(() => {})),
}));

const setRuntimeConfig = (config: unknown) => {
  vi.stubGlobal('window', { RUNTIME_CONFIG: config });
};

describe('api client request URL composition (real axios)', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('joins the resolved base path and request path with a single slash', async () => {
    const dispatched: string[] = [];
    const adapter = (config: any) => {
      dispatched.push(axios.getUri(config));
      return Promise.resolve({
        data: {},
        status: 200,
        statusText: 'OK',
        config,
        headers: {},
      });
    };

    setRuntimeConfig({ VITE_API_BASE_URL: '/api/' });
    const { api } = await import('./apiClient');
    await api.get('/clusters', { adapter: adapter as any });

    setRuntimeConfig({ VITE_API_BASE_URL: '/' });
    await api.get('/auth/login', { adapter: adapter as any });

    setRuntimeConfig({ VITE_API_BASE_URL: 'http://bad-host.example/x' });
    await api.get('/clusters', { adapter: adapter as any });

    setRuntimeConfig({ VITE_API_BASE_URL: '/gateway/api' });
    await api.get('/logs/task/1', {
      params: { source: 'engine' },
      adapter: adapter as any,
    });

    expect(dispatched).toEqual([
      '/api/clusters',
      '/auth/login',
      '/api/clusters',
      '/gateway/api/logs/task/1?source=engine',
    ]);
  });
});
