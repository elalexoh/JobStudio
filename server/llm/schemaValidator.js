/**
 * Extractor y validador estricto de la respuesta JSON estructurada del LLM.
 */

const ALLOWED_VERDICTS = new Set(['LATAM_ELIGIBLE', 'GLOBAL', 'RESTRICTED']);

/**
 * Extrae un objeto JSON desde texto plano o bloques ```json ... ```.
 * @param {string} rawContent
 * @returns {object}
 */
export function extractJsonObject(rawContent) {
  if (!rawContent || typeof rawContent !== 'string') {
    throw new Error('Respuesta vacía del modelo LLM');
  }

  const trimmed = rawContent.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
    throw new Error('No se encontró un objeto JSON válido en la respuesta');
  }

  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

function normalizeCvAdaptation(cvAdapt = {}) {
  const source = cvAdapt && typeof cvAdapt === 'object' ? cvAdapt : {};
  const overrides = Array.isArray(source.experience_bullet_overrides)
    ? source.experience_bullet_overrides
        .filter((o) => o && typeof o.company === 'string' && Array.isArray(o.bullets))
        .map((o) => ({
          company: o.company.trim(),
          bullets: o.bullets.map((b) => String(b).trim()).filter(Boolean)
        }))
    : [];

  return {
    target_title: String(source.target_title || '').trim(),
    custom_summary: String(source.custom_summary || '').trim(),
    prioritized_skills: Array.isArray(source.prioritized_skills)
      ? source.prioritized_skills.map(String)
      : [],
    experience_bullet_overrides: overrides
  };
}

/**
 * Valida y normaliza el contrato de análisis del LLM.
 * @param {object} parsed
 * @returns {object}
 */
export function validateGemmaAnalysis(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('El payload de análisis debe ser un objeto JSON');
  }

  const rawScore = Number(parsed.score);
  if (Number.isNaN(rawScore) || rawScore < 0 || rawScore > 100) {
    throw new Error(`Score inválido: ${parsed.score}`);
  }

  const verdict = String(parsed.remote_verdict || '').toUpperCase();
  if (!ALLOWED_VERDICTS.has(verdict)) {
    throw new Error(`remote_verdict inválido: ${parsed.remote_verdict}`);
  }

  const lang = parsed.language === 'es' ? 'es' : 'en';
  const legacyAdapt = parsed.cv_adaptation || null;
  const cvAdaptationEs = normalizeCvAdaptation(parsed.cv_adaptation_es || legacyAdapt || {});
  const cvAdaptationEn = normalizeCvAdaptation(parsed.cv_adaptation_en || legacyAdapt || {});
  const primaryAdaptation = lang === 'es' ? cvAdaptationEs : cvAdaptationEn;

  return {
    score: Math.round(rawScore),
    language: lang,
    remote_verdict: verdict,
    red_flags: Array.isArray(parsed.red_flags) ? parsed.red_flags.map(String) : [],
    matched_keywords: Array.isArray(parsed.matched_keywords) ? parsed.matched_keywords.map(String) : [],
    missing_keywords: Array.isArray(parsed.missing_keywords) ? parsed.missing_keywords.map(String) : [],
    cv_adaptation: primaryAdaptation,
    cv_adaptation_es: cvAdaptationEs,
    cv_adaptation_en: cvAdaptationEn,
    outreach_pitch_3_lines: String(parsed.outreach_pitch_3_lines || '').trim()
  };
}
