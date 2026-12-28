import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { extractActivityFromImageBuffer } from '../processor/imageAnalyzerCloudflare';

describe('extractActivityFromImageBuffer', () => {
  afterEach(() => mock.restoreAll());

  it('pede resposta determinística e com espaço para o JSON completo', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'conta';
    process.env.CLOUDFLARE_API_TOKEN = 'token';
    const fetchMock = mock.method(globalThis, 'fetch', async () =>
      Response.json({ success: true, result: { response: { km: 5, pace: null } } }),
    );

    await extractActivityFromImageBuffer(Buffer.from('img'), 'image/png');

    const body = JSON.parse(String(fetchMock.mock.calls[0].arguments[1]?.body));
    assert.equal(body.temperature, 0);
    assert.equal(body.max_tokens, 256);
  });
});
