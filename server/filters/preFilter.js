/**
 * Compuerta determinista previa a Gemma:
 * - Frescura estricta (< maxAgeHours, default 24h)
 * - Red flags geográficos/legales en title, location, countries y description
 * - Normalización de URL canónica y deduplicación
 */

const HARD_RED_FLAG_PATTERNS = [
  /\bus\s+only\b/i,
  /\busa\s+only\b/i,
  /\bunited\s+states\s+only\b/i,
  /\bw2\s+only\b/i,
  /\bmust\s+be\s+authorized\s+to\s+work\s+in\s+the\s+u\.?s\.?\b/i,
  /\bmust\s+reside\s+in\s+(?:the\s+)?(?:us|usa|united\s+states|uk|canada|eu)\b/i,
  /\bus\s+work\s+authorization\s+required\b/i,
  /\bno\s+visa\s+sponsorship\b/i,
  /\bsecurity\s+clearance\b/i,
  /\bcitizens?\s+only\b/i,
  /\buk\s+only\b/i,
  /\beu\s+only\b/i,
  /\bcanada\s+only\b/i,
  /\bchile\s+only\b|\bsolo\s+chile\b|\bresidencia\s+en\s+chile\b/i,
  /\bcolombia\s+only\b|\bsolo\s+colombia\b|\bresidencia\s+en\s+colombia\b/i,
  /\bargentina\s+only\b|\bsolo\s+argentina\b|\bresidencia\s+en\s+argentina\b/i,
  /\bm[eé]xico\s+only\b|\bsolo\s+m[eé]xico\b|\bresidencia\s+en\s+m[eé]xico\b/i,
  /\bespa[nñ]a\s+only\b|\bsolo\s+espa[nñ]a\b|\bspain\s+only\b/i
];

const NON_DEV_TITLE_PATTERNS = [
  /\bcustomer\s+success\b/i,
  /\baccount\s+executive\b/i,
  /\bsales\b/i,
  /\bbusiness\s+development\b/i,
  /\bmarketing\b/i,
  /\brecruiter\b|\btalent\s+acquisition\b/i,
  /\bhuman\s+resources\b|\bpeople\s+ops\b/i,
  /\bfinance\b|\baccountant\b|\blegal\s+counsel\b/i,
  /\btransformation\s+owner\b/i,
  /\bproduct\s+manager\b|\bproject\s+manager\b/i
];

const STACK_SKILL_GROUPS = [
  { label: 'Angular', patterns: [/\bangular\b/i, /\brxjs\b/i] },
  { label: 'Vue.js', patterns: [/\bvue(?:\.?js)?\b/i, /\bnuxt(?:\.?js)?\b/i, /\bpinia\b/i] },
  { label: 'TypeScript', patterns: [/\btypescript\b/i] },
  { label: 'JavaScript', patterns: [/\bjavascript\b/i, /\becmascript\b/i] },
  { label: 'React', patterns: [/\breact(?:\.?js)?\b/i] },
  { label: 'Python', patterns: [/\bpython\b/i] },
  { label: 'Flask', patterns: [/\bflask\b/i] },
  { label: 'Django', patterns: [/\bdjango\b/i] },
  { label: 'PHP / Laravel', patterns: [/\blaravel\b/i, /\bphp\b/i] },
  { label: 'Node.js', patterns: [/\bnode(?:\.?js)?\b/i] },
  { label: 'Full Stack', patterns: [/\bfull[\s-]?stack\b/i] },
  { label: 'Frontend', patterns: [/\bfront[\s-]?end\b/i] },
  { label: 'Web Components', patterns: [/\bweb\s+components?\b/i, /\bshadow\s+dom\b/i] },
  { label: 'SCSS / CSS3', patterns: [/\bsass\b/i, /\bscss\b/i, /\bcss3\b/i, /\bhtml5\b/i] },
  { label: 'Docker', patterns: [/\bdocker\b/i] },
  { label: 'SQL / MongoDB', patterns: [/\bmysql\b/i, /\bmongodb\b/i, /\bpostgresql\b/i, /\bsql\b/i] }
];

/**
 * Evalúa relevancia técnica determinista contra el stack de Frederick (sin IA).
 * @param {object} job
 * @returns {{ relevant: boolean, score: number, matchPercentage: number, matchedSkills: string[], reason: string|null }}
 */
export function evaluateDeterministicStack(job) {
  const title = String(job.title || '');
  const desc = String(job.description || '');

  for (const pat of NON_DEV_TITLE_PATTERNS) {
    if (pat.test(title)) {
      return {
        relevant: false,
        score: 0,
        matchPercentage: 0,
        matchedSkills: [],
        reason: `Rol fuera de perfil técnico: "${title}"`
      };
    }
  }

  let score = 0;
  const matchedSkills = [];

  for (const group of STACK_SKILL_GROUPS) {
    const inTitle = group.patterns.some((p) => p.test(title));
    const inDesc = group.patterns.some((p) => p.test(desc));

    if (inTitle) {
      score += 25;
      matchedSkills.push(group.label);
    } else if (inDesc) {
      score += 12;
      matchedSkills.push(group.label);
    }
  }

  if (matchedSkills.length === 0 || score < 12) {
    return {
      relevant: false,
      score,
      matchPercentage: 0,
      matchedSkills: [],
      reason: 'Sin coincidencia con el stack principal (Angular/Vue/React/TS/Python/PHP/Node)'
    };
  }

  const matchPercentage = Math.min(Math.round((score / 75) * 100), 99);
  return {
    relevant: true,
    score,
    matchPercentage,
    matchedSkills,
    reason: null
  };
}

const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'gh_src'
]);

/**
 * Normaliza una URL eliminando parámetros de tracking y trailing slashes.
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizeCanonicalUrl(rawUrl = '') {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const parsed = new URL(rawUrl.trim());
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    parsed.hash = '';
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Genera una clave normalizada de deduplicación company + title.
 * @param {string} company
 * @param {string} title
 * @returns {string}
 */
export function buildDedupeKey(company = '', title = '') {
  const clean = (val) =>
    String(val || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  return `${clean(company)}::${clean(title)}`;
}

/**
 * Evalúa si una vacante está dentro de la ventana de frescura (maxAgeHours).
 * @param {string|number|Date} publishedAt
 * @param {number} maxAgeHours
 * @param {number} nowMs
 * @returns {{ fresh: boolean, ageHours: number | null }}
 */
export function checkFreshness(publishedAt, maxAgeHours = 24, nowMs = Date.now()) {
  if (!publishedAt) return { fresh: false, ageHours: null };
  const ts = new Date(publishedAt).getTime();
  if (Number.isNaN(ts)) return { fresh: false, ageHours: null };
  const ageHours = (nowMs - ts) / (1000 * 60 * 60);
  return {
    fresh: ageHours <= maxAgeHours && ageHours >= -24,
    ageHours: Math.round(ageHours * 10) / 10
  };
}

/**
 * Detecta restricciones geográficas/legales en título, ubicación y descripción.
 * @param {object} job
 * @returns {string | null} Motivo de descarte o null si es elegible.
 */
export function detectHardRedFlag(job) {
  const title = String(job.title || '');
  const location = String(job.location || '');
  const description = String(job.description || '');
  const countries = Array.isArray(job.countries) ? job.countries.join(' ') : String(job.countries || '');

  const isVenezuela = /venezuela|caracas/i.test(`${location} ${countries}`);

  if (!isVenezuela && job.isRemote === false) {
    return 'Presencial fuera de Venezuela';
  }

  const combinedText = `${title}\n${location}\n${countries}\n${description}`;
  for (const pattern of HARD_RED_FLAG_PATTERNS) {
    const match = combinedText.match(pattern);
    if (match) {
      return `Restricción geográfica/legal detectada: "${match[0]}"`;
    }
  }

  // Si countries está explícitamente acotado a un país extranjero sin mencionar remote/worldwide/latam
  if (!isVenezuela && Array.isArray(job.countries) && job.countries.length > 0) {
    const cText = job.countries.join(' ').toLowerCase();
    const mentionsOpenRemote = /worldwide|anywhere|latam|latin america|global|venezuela/.test(cText);
    const mentionsRestrictedGeo = /\b(us|usa|united states|uk|canada|germany|spain|france|emea|europe)\b/.test(cText);
    if (mentionsRestrictedGeo && !mentionsOpenRemote) {
      return `País restringido: ${job.countries.join(', ')}`;
    }
  }

  return null;
}

/**
 * Aplica pre-filtro completo y deduplicación sobre un lote de vacantes crudas.
 * @param {object[]} rawJobs
 * @param {{ maxAgeHours?: number, nowMs?: number, existingKeys?: Set<string>, existingUrls?: Set<string> }} options
 */
export function preFilterJobs(rawJobs = [], options = {}) {
  const maxAgeHours = options.maxAgeHours ?? 24;
  const maxAgeHoursEs = options.maxAgeHoursEs ?? 72;
  const nowMs = options.nowMs ?? Date.now();
  const seenUrls = new Set(options.existingUrls || []);
  const seenKeys = new Set(options.existingKeys || []);

  const accepted = [];
  const discarded = [];
  let duplicatesCount = 0;

  for (const job of rawJobs) {
    if (!job || !job.title) continue;

    const canonicalUrl = normalizeCanonicalUrl(job.atsUrl || job.url || '');
    const dedupeKey = buildDedupeKey(job.company, job.title);

    if ((canonicalUrl && seenUrls.has(canonicalUrl)) || seenKeys.has(dedupeKey)) {
      duplicatesCount += 1;
      continue;
    }

    if (canonicalUrl) seenUrls.add(canonicalUrl);
    seenKeys.add(dedupeKey);

    const isSpanish =
      job.language === 'es' ||
      /\b(desarrollador|programador|ingeniero|remoto|experiencia|requisitos)\b/i.test(`${job.title} ${job.description || ''}`);
    const effectiveMaxHours = isSpanish ? maxAgeHoursEs : maxAgeHours;

    const { fresh, ageHours } = checkFreshness(job.publishedAt || job.date, effectiveMaxHours, nowMs);
    if (!fresh) {
      discarded.push({
        ...job,
        canonicalUrl,
        dedupeKey,
        state: 'Discarded',
        discardReason: `Publicada hace ${ageHours ?? '?'}h (límite ${effectiveMaxHours}h)`
      });
      continue;
    }

    const redFlagReason = detectHardRedFlag(job);
    if (redFlagReason) {
      discarded.push({
        ...job,
        canonicalUrl,
        dedupeKey,
        state: 'Discarded',
        discardReason: redFlagReason
      });
      continue;
    }

    const stackEval = evaluateDeterministicStack(job);
    if (!stackEval.relevant) {
      discarded.push({
        ...job,
        canonicalUrl,
        dedupeKey,
        state: 'Discarded',
        discardReason: stackEval.reason
      });
      continue;
    }

    accepted.push({
      ...job,
      canonicalUrl,
      dedupeKey,
      publishedAt: job.publishedAt || job.date,
      score: stackEval.score,
      matchPercentage: stackEval.matchPercentage,
      matchedSkills: stackEval.matchedSkills,
      state: 'Scraped',
      discardReason: null
    });
  }

  return {
    accepted,
    discarded,
    stats: {
      totalInput: rawJobs.length,
      accepted: accepted.length,
      discarded: discarded.length,
      duplicates: duplicatesCount
    }
  };
}
