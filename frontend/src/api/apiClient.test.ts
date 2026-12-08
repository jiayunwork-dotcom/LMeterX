import { beforeEach, describe, expect, it, vi } from 'vitest';

const { requestMock, getTokenMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
  getTokenMock: vi.fn(),
}));

vi.mock('axios', () => ({
  default: {
    create: () => ({
      request: requestMock,
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    }),
  },
  AxiosHeaders: class AxiosHeaders {
    set() {
      return this;
    }
  },
}));

vi.mock('../utils/auth', () => ({
  getToken: getTokenMock,
}));

vi.mock('../utils/sessionExpired', () => ({
  handleUnauthorized: vi.fn(),
  handleUnauthorizedError: vi.fn(() => false),
  waitForLoginRedirect: vi.fn(() => new Promise(() => {})),
}));

const setRuntimeConfig = (config: unknown) => {
  vi.stubGlobal('window', { RUNTIME_CONFIG: config });
};

const okResponse = { data: {}, status: 200, statusText: 'OK' };

describe('api client base URL resolution', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
    requestMock.mockReset();
    requestMock.mockResolvedValue(okResponse);
    getTokenMock.mockReset();
  });

  it('resolves the base path at call time from the latest /env.js', async () => {
    setRuntimeConfig({ VITE_API_BASE_URL: '/first-api' });
    const { api } = await import('./apiClient');

    await api.get('/clusters');
    expect(requestMock.mock.calls[0][0]).toMatchObject({
      baseURL: '/first-api',
      url: '/clusters',
      method: 'get',
    });

    setRuntimeConfig({ VITE_API_BASE_URL: '/second-api' });
    await api.get('/clusters');
    expect(requestMock.mock.calls[1][0]).toMatchObject({
      baseURL: '/second-api',
      url: '/clusters',
      method: 'get',
    });
  });

  it('falls back to the build default for missing or invalid runtime paths', async () => {
    setRuntimeConfig({});
    const { api } = await import('./apiClient');

    await api.get('/clusters');
    expect(requestMock.mock.calls[0][0].baseURL).toBe('/api');

    setRuntimeConfig({ VITE_API_BASE_URL: 'http://evil.example/api' });
    await api.get('/clusters');
    expect(requestMock.mock.calls[1][0].baseURL).toBe('/api');

    setRuntimeConfig({ VITE_API_BASE_URL: '' });
    await api.get('/clusters');
    expect(requestMock.mock.calls[2][0].baseURL).toBe('/api');
  });

  it('freezes the base path on a started request even if /env.js reloads', async () => {
    setRuntimeConfig({ VITE_API_BASE_URL: '/first-api' });
    const { api } = await import('./apiClient');

    let resolveRequest: (value: unknown) => void = () => {};
    requestMock.mockImplementation(
      () =>
        new Promise(resolve => {
          resolveRequest = resolve;
        })
    );

    const pendingCall = api.get('/clusters');
    const capturedConfig = requestMock.mock.calls[0][0];
    expect(capturedConfig.baseURL).toBe('/first-api');

    // Reloading /env.js before the request promise settles must not redirect
    // the in-flight call.
    setRuntimeConfig({ VITE_API_BASE_URL: '/second-api' });
    expect(capturedConfig.baseURL).toBe('/first-api');

    resolveRequest(okResponse);
    await pendingCall;

    // The next call uses the newly loaded path.
    requestMock.mockResolvedValue(okResponse);
    await api.get('/clusters');
    expect(requestMock.mock.calls[1][0].baseURL).toBe('/second-api');
  });

  it('keeps the two URL entry points in sync after a runtime reload', async () => {
    setRuntimeConfig({ VITE_API_BASE_URL: '/runtime-api' });
    const [{ api }, { logApi }] = await Promise.all([
      import('./apiClient'),
      import('./services'),
    ]);

    await api.get('/logs/task/task-1', { params: { source: 'engine' } });
    expect(requestMock.mock.calls[0][0]).toMatchObject({
      baseURL: '/runtime-api',
      url: '/logs/task/task-1',
    });

    expect(logApi.getTaskLogDownloadUrl('task-1', 'engine')).toBe(
      '/runtime-api/logs/task/task-1/download?source=engine'
    );

    // Site root base: single slash junction, query string preserved.
    setRuntimeConfig({ VITE_API_BASE_URL: '/' });
    expect(logApi.getTaskLogDownloadUrl('task 1', 'engine')).toBe(
      '/logs/task/task%201/download?source=engine'
    );
    await api.get('/clusters');
    expect(requestMock.mock.calls[1][0].baseURL).toBe('/');

    // Invalid runtime value: both entries fall back to the build default.
    setRuntimeConfig({ VITE_API_BASE_URL: 'http://host/api' });
    expect(logApi.getTaskLogDownloadUrl('task-1', 'engine')).toBe(
      '/api/logs/task/task-1/download?source=engine'
    );
    await api.get('/clusters');
    expect(requestMock.mock.calls[2][0].baseURL).toBe('/api');
  });
});
