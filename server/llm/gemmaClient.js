import { sanitizeJobHtml } from './htmlSanitizer.js';
import { extractJsonObject, validateGemmaAnalysis } from './schemaValidator.js';

const SYSTEM_PROMPT = `You are a strict Technical Recruiter and ATS Optimization Engine.
Your task is to evaluate a job posting against the candidate's REAL master CV and return ONLY a valid JSON object.

STRICT ANTI-HALLUCINATION RULES:
1. NEVER invent companies, job titles, years of experience, degrees, or technologies not present in master_cv.
2. In cv_adaptation.experience_bullet_overrides, ONLY reorder, prioritize, or slightly rephrase the candidate's real bullets from master_cv to highlight relevant ATS keywords.
3. Candidate location is Caracas, Venezuela (UTC-4, 100% Remote LATAM/Worldwide). Flag any US-only, W2-only, EU-only, or visa-restricted requirement in red_flags and set remote_verdict to "RESTRICTED".
4. outreach_pitch_3_lines must be maximum 3 concise lines tailored to the company and role.
5. BILINGUAL CV ADAPTATION: Generate BOTH "cv_adaptation_es" (strictly in Spanish) and "cv_adaptation_en" (strictly in English), each with target_title, custom_summary, prioritized_skills, and experience_bullet_overrides. For "outreach_pitch_3_lines", detect the job posting language ("es" or "en") and write it in THAT SAME LANGUAGE.

REQUIRED JSON SCHEMA:
{
  "score": <integer 0-100>,
  "language": "en" | "es",
  "remote_verdict": "LATAM_ELIGIBLE" | "GLOBAL" | "RESTRICTED",
  "red_flags": ["string"],
  "matched_keywords": ["string"],
  "missing_keywords": ["string"],
  "cv_adaptation_es": {
    "target_title": "string",
    "custom_summary": "string",
    "prioritized_skills": ["string"],
    "experience_bullet_overrides": [
      { "company": "string", "bullets": ["string"] }
    ]
  },
  "cv_adaptation_en": {
    "target_title": "string",
    "custom_summary": "string",
    "prioritized_skills": ["string"],
    "experience_bullet_overrides": [
      { "company": "string", "bullets": ["string"] }
    ]
  },
  "outreach_pitch_3_lines": "string"
}`;

/**
 * Cliente OpenAI-compatible para modelos LLM (LM Studio / Ollama / OpenRouter).
 */
export class GemmaClient {
  /**
   * @param {{ llmBaseUrl: string, llmModel: string, llmApiKey: string, llmTimeoutMs: number }} config
   * @param {typeof fetch} fetchImpl
   */
  constructor(config, fetchImpl = globalThis.fetch) {
    this.config = config;
    this.fetchImpl = fetchImpl;
  }

  async checkHealth() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await this.fetchImpl(`${this.config.llmBaseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.config.llmApiKey}` },
        signal: controller.signal
      });
      return { ok: res.ok, status: res.status };
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      clearTimeout(timer);
    }
  }

  async _callChatCompletion(userPrompt) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.llmTimeoutMs);
    const endpoint = `${this.config.llmBaseUrl}/chat/completions`;

    console.log(`\n========== [LLM REQUEST -> ${endpoint}] ==========`);
    console.log(`Model: ${this.config.llmModel} | Timeout: ${this.config.llmTimeoutMs}ms | Prompt chars: ${userPrompt.length}`);
    console.log('--- USER PROMPT ---\n' + userPrompt);
    console.log('====================================================\n');

    try {
      const res = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.llmApiKey}`
        },
        body: JSON.stringify({
          model: this.config.llmModel,
          temperature: 0.1,
          ...(this.config.llmBaseUrl?.includes('openrouter.ai') ? { reasoning: { enabled: false } } : {}),
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt }
          ]
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        console.error(`[LLM HTTP ERROR ${res.status}]:`, errBody);
        throw new Error(`LLM HTTP ${res.status}: ${errBody.slice(0, 200)}`);
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || '';
      console.log(`\n========== [LLM RAW RESPONSE] ==========`);
      console.log(content);
      console.log('==========================================\n');
      return content;
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error(`Timeout tras ${Math.round(this.config.llmTimeoutMs / 1000)}s esperando a ${this.config.llmBaseUrl}`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Evalúa una vacante contra master_cv.json con 1 reintento automático si el JSON viene malformado.
   * @param {object} job
   * @param {object} masterCv
   */
  async evaluateJob(job, masterCv) {
    const cleanDescription = sanitizeJobHtml(job.description || '');
    const compactCv = {
      title: masterCv.basics?.title,
      summary: masterCv.summary,
      skills: masterCv.skills,
      experience: (masterCv.experience || []).map((e) => ({
        company: e.company,
        role: e.role,
        period: `${e.startDate} - ${e.endDate}`,
        bullets: (e.bullets || []).map((b) => b.text)
      })),
      languages: masterCv.languages
    };

    const userPrompt = `JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Description:
${cleanDescription}

CANDIDATE MASTER CV:
${JSON.stringify(compactCv)}`;

    let lastError = null;
    let lastRawResponse = '';
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const promptToSend =
          attempt === 0
            ? userPrompt
            : `${userPrompt}\n\nIMPORTANT: Your previous response was not valid JSON (${lastError?.message}). Return ONLY raw valid JSON matching the schema.`;
        const rawContent = await this._callChatCompletion(promptToSend);
        lastRawResponse = rawContent;
        const parsed = extractJsonObject(rawContent);
        const validated = validateGemmaAnalysis(parsed);
        return {
          ok: true,
          cleanDescription,
          analysis: validated,
          debug: {
            model: this.config.llmModel,
            endpoint: this.config.llmBaseUrl,
            prompt: promptToSend,
            rawResponse: rawContent
          }
        };
      } catch (err) {
        lastError = err;
        console.error(`[LLMClient] Intento ${attempt + 1} fallido:`, err.message);
        if (err.message.startsWith('Timeout')) {
          break;
        }
      }
    }

    return {
      ok: false,
      cleanDescription,
      error: lastError?.message || 'Error desconocido al evaluar con IA',
      debug: {
        model: this.config.llmModel,
        endpoint: this.config.llmBaseUrl,
        prompt: userPrompt,
        rawResponse: lastRawResponse
      }
    };
  }
}
