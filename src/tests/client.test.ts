import { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { api } from '../api/client';

describe('interceptor de resposta da API', () => {
  let originalAdapter: typeof api.defaults.adapter;

  beforeEach(() => {
    originalAdapter = api.defaults.adapter!;
    api.defaults.adapter = async (config) => {
      const response = {
        data: { message: 'E-mail ou senha inválidos.' },
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config,
      };

      throw new AxiosError(
        'Request failed with status code 401',
        AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        response
      );
    };

    window.history.replaceState(null, '', '/login');
    localStorage.setItem('@T4English:token', 'existing-token');
    localStorage.setItem('@T4English:user', '{"name":"Existing user"}');
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    localStorage.clear();
  });

  it('preserva a sessão local ao retornar 401 no endpoint de login', async () => {
    await expect(api.post('/Auth/login', { email: 'user@example.com', password: 'wrong' }))
      .rejects.toMatchObject({
        response: {
          status: 401,
          data: { message: 'E-mail ou senha inválidos.' },
        },
      });

    expect(localStorage.getItem('@T4English:token')).toBe('existing-token');
    expect(localStorage.getItem('@T4English:user')).toBe('{"name":"Existing user"}');
  });
});
