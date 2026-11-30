/**
 * Ingestores directos para ATS públicos (Greenhouse, Lever, Ashby)
 * y extractor de links ATS embebidos en descripciones de bolsas.
 */

const ATS_URL_REGEX = /https?:\/\/(?:boards\.greenhouse\.io|job-boards\.greenhouse\.io|jobs\.lever\.co|jobs\.ashbyhq\.com)\/[^\s"'<>)]+/i;

/**
 * Extrae el primer enlace directo a Greenhouse, Lever o Ashby encontrado en un texto.
 * @param {string} text
 * @returns {string|null}
 */
export function extractEmbeddedAtsUrl(text = '') {
  if (!text || typeof text !== 'string') return null;
  const match = text.match(ATS_URL_REGEX);
  return match ? match[0].replace(/[.,;]+$/, '') : null;
}

function capitalizeSlug(slug = '') {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

export function normalizeGreenhouseJobs(data, companySlug) {
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  const company = capitalizeSlug(companySlug);
  return jobs.map((item) => ({
    id: `gh_${companySlug}_${item.id}`,
    title: item.title || '',
    company,
    url: item.absolute_url || `https://boards.greenhouse.io/${companySlug}/jobs/${item.id}`,
    atsUrl: item.absolute_url || `https://boards.greenhouse.io/${companySlug}/jobs/${item.id}`,
    location: item.location?.name || 'Remote',
    countries: item.location?.name ? [item.location.name] : [],
    isRemote: /remote|worldwide|anywhere|latam/i.test(item.location?.name || ''),
    description: item.content || '',
    source: 'Greenhouse',
    publishedAt: item.updated_at || new Date().toISOString()
  }));
}

export function normalizeLeverJobs(data, companySlug) {
  const jobs = Array.isArray(data) ? data : [];
  const company = capitalizeSlug(companySlug);
  return jobs.map((item) => {
    const loc = item.categories?.location || 'Remote';
    return {
      id: `lever_${companySlug}_${item.id}`,
      title: item.text || '',
      company,
      url: item.hostedUrl || `https://jobs.lever.co/${companySlug}/${item.id}`,
      atsUrl: item.hostedUrl || `https://jobs.lever.co/${companySlug}/${item.id}`,
      location: loc,
      countries: [loc],
      isRemote: /remote|worldwide|anywhere|latam/i.test(loc),
      description: item.descriptionPlain || item.description || '',
      source: 'Lever',
      publishedAt: item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString()
    };
  });
}

export function normalizeAshbyJobs(data, companySlug) {
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  const company = capitalizeSlug(companySlug);
  return jobs.map((item) => {
    const loc = item.location || 'Remote';
    return {
      id: `ashby_${companySlug}_${item.id}`,
      title: item.title || '',
      company,
      url: item.jobUrl || `https://jobs.ashbyhq.com/${companySlug}/${item.id}`,
      atsUrl: item.jobUrl || `https://jobs.ashbyhq.com/${companySlug}/${item.id}`,
      location: loc,
      countries: [loc],
      isRemote: item.isRemote === true || /remote|worldwide|anywhere|latam/i.test(loc),
      description: item.descriptionHtml || item.descriptionPlain || '',
      source: 'Ashby',
      publishedAt: item.publishedAt || new Date().toISOString()
    };
  });
}

async function fetchJsonSafe(url, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Consulta todos los boards configurados en ats_watchlist.json.
 */
export async function fetchAllAtsJobs(watchlist, fetchImpl = globalThis.fetch) {
  const tasks = [];

  for (const slug of watchlist?.greenhouse || []) {
    tasks.push(
      fetchJsonSafe(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`, fetchImpl)
        .then((d) => (d ? normalizeGreenhouseJobs(d, slug) : []))
    );
  }
  for (const slug of watchlist?.lever || []) {
    tasks.push(
      fetchJsonSafe(`https://api.lever.co/v0/postings/${slug}?mode=json`, fetchImpl)
        .then((d) => (d ? normalizeLeverJobs(d, slug) : []))
    );
  }
  for (const slug of watchlist?.ashby || []) {
    tasks.push(
      fetchJsonSafe(`https://api.ashbyhq.com/posting-api/job-board/${slug}`, fetchImpl)
        .then((d) => (d ? normalizeAshbyJobs(d, slug) : []))
    );
  }

  const results = await Promise.allSettled(tasks);
  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}
