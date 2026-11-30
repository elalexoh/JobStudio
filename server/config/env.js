import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

/**
 * Carga y normaliza la configuración de entorno del pipeline local.
 * @param {Record<string, string | undefined>} envSource
 */
export function loadEnvConfig(envSource = process.env) {
  const baseUrl = (envSource.LLM_BASE_URL || 'http://localhost:1234/v1').replace(/\/+$/, '');
  return {
    llmBaseUrl: baseUrl,
    llmModel: envSource.LLM_MODEL || 'gemma-4-e4b',
    llmApiKey: envSource.LLM_API_KEY || 'lm-studio',
    llmTimeoutMs: Number(envSource.LLM_TIMEOUT_MS) || 120000,
    port: Number(envSource.PORT) || 3001,
    maxJobAgeHours: Number(envSource.MAX_JOB_AGE_HOURS) || 24,
    minPdfScore: Number(envSource.MIN_PDF_SCORE) || 75,
    rootDir: ROOT_DIR,
    dataDir: path.join(ROOT_DIR, 'data'),
    outputCvDir: path.join(ROOT_DIR, 'output', 'cv')
  };
}
