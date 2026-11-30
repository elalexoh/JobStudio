import { describe, it, expect, vi } from 'vitest';
import { sanitizeJobHtml } from '../../server/llm/htmlSanitizer.js';
import { extractJsonObject, validateGemmaAnalysis } from '../../server/llm/schemaValidator.js';
import { GemmaClient } from '../../server/llm/gemmaClient.js';
import gemmaFixtures from '../fixtures/gemma_responses.json';
import masterCv from '../../data/master_cv.json';

describe('htmlSanitizer, schemaValidator y GemmaClient', () => {
  it('limpia HTML doblemente escapado y respeta límite de caracteres', () => {
    const dirty = '&lt;p&gt;Hello &lt;strong&gt;Angular&lt;/strong&gt;&lt;/p&gt;&lt;ul&gt;&lt;li&gt;RxJS&lt;/li&gt;&lt;/ul&gt;';
    const clean = sanitizeJobHtml(dirty, 500);
    expect(clean).toContain('Hello Angular');
    expect(clean).toContain('- RxJS');
    expect(clean).not.toContain('<p>');
  });

  it('extrae JSON envuelto en markdown y valida esquema estricto', () => {
    const wrapped = '```json\n' + JSON.stringify(gemmaFixtures.valid) + '\n```';
    const parsed = extractJsonObject(wrapped);
    const validated = validateGemmaAnalysis(parsed);
    expect(validated.score).toBe(86);
    expect(validated.remote_verdict).toBe('LATAM_ELIGIBLE');
  });

  it('reintenta una vez ante JSON inválido y devuelve análisis válido con mock de LM Studio', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'not valid json at all' } }] })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ choices: [{ message: { content: JSON.stringify(gemmaFixtures.valid) } }] })
      });

    const client = new GemmaClient(
      {
        llmBaseUrl: 'http://localhost:1234/v1',
        llmModel: 'gemma-4-e4b',
        llmApiKey: 'lm-studio',
        llmTimeoutMs: 5000
      },
      fetchMock
    );

    const result = await client.evaluateJob(
      { title: 'Senior Angular Engineer', company: 'Acme', location: 'Remote', description: '<p>Angular</p>' },
      masterCv
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.ok).toBe(true);
    expect(result.analysis.score).toBe(86);
  });

  it('degrada de forma segura sin lanzar excepción si LM Studio está apagado', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    const client = new GemmaClient(
      {
        llmBaseUrl: 'http://localhost:1234/v1',
        llmModel: 'gemma-4-e4b',
        llmApiKey: 'lm-studio',
        llmTimeoutMs: 1000
      },
      fetchMock
    );

    const result = await client.evaluateJob(
      { title: 'Senior Vue Engineer', company: 'Globex', location: 'Remote', description: 'Vue 3' },
      masterCv
    );

    expect(result.ok).toBe(false);
    expect(result.error).toContain('ECONNREFUSED');
  });
});
