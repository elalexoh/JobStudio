import { extractEmbeddedAtsUrl } from './atsIngestor.js';

/**
 * Ingestores server-side para bolsas remotas:
 * - Get on Board (múltiples categorías tech)
 * - Remotive
 * - We Work Remotely (RSS XML)
 * - Working Nomads
 */

async function fetchTextOrJson(url, asJson, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetchImpl(url, {
      headers: {
        Accept: asJson ? 'application/json' : 'application/xml, text/xml',
        'User-Agent': 'JobMatcherStudio/2.0'
      },
      signal: controller.signal
    });
    if (!res.ok) return null;
    return asJson ? await res.json() : await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function parseWwrRss(xmlText = '') {
  if (!xmlText || typeof xmlText !== 'string') return [];
  const items = [];
  const itemMatches = xmlText.match(/<item>[\s\S]*?<\/item>/gi) || [];

  for (const block of itemMatches) {
    const extractTag = (tag) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      if (!m) return '';
      return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
    };

    const fullTitle = extractTag('title');
    const link = extractTag('link');
    const pubDate = extractTag('pubDate');
    const region = extractTag('region') || 'Anywhere in the World';
    const description = extractTag('description');

    const [companyPart, ...titleParts] = fullTitle.split(':');
    const company = titleParts.length > 0 ? companyPart.trim() : 'WWR Company';
    const title = titleParts.length > 0 ? titleParts.join(':').trim() : fullTitle;
    const atsUrl = extractEmbeddedAtsUrl(description);

    if (!title) continue;

    items.push({
      id: `wwr_${Buffer.from(link || title).toString('base64url').slice(0, 16)}`,
      title,
      company,
      url: link,
      atsUrl: atsUrl || link,
      location: `Remote (${region})`,
      countries: [region],
      isRemote: true,
      description,
      source: 'We Work Remotely',
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString()
    });
  }

  return items;
}

async function fetchGetOnBoardCategory(category, fetchImpl) {
  const data = await fetchTextOrJson(
    `https://www.getonbrd.com/api/v0/categories/${category}/jobs`,
    true,
    fetchImpl
  );
  if (!data || !Array.isArray(data.data)) return [];

  return data.data.map((item) => {
    const attr = item.attributes || {};
    const isRemote =
      (attr.remote === true || attr.remote_modality === 'fully_remote') &&
      attr.remote_modality !== 'hybrid' &&
      attr.remote_modality !== 'no_remote';
    const desc = `${attr.description_headline || ''}\n\n${attr.description || ''}`;
    const url = item.links?.public_url || `https://www.getonbrd.com/jobs/${item.id}`;
    const atsUrl = extractEmbeddedAtsUrl(desc);
    const slugParts = String(item.id || '').split('-').filter(Boolean);
    const companyGuess = slugParts.length >= 2 ? slugParts[slugParts.length - 2] : 'Empresa GetOnBoard';

    return {
      id: `gob_${item.id}`,
      title: attr.title || '',
      company: companyGuess.charAt(0).toUpperCase() + companyGuess.slice(1),
      url,
      atsUrl: atsUrl || url,
      location: isRemote ? `Remote (${attr.remote_zone || 'LATAM'})` : `${attr.city || ''} ${attr.country || ''}`.trim(),
      countries: attr.countries || (attr.country ? [attr.country] : []),
      isRemote,
      description: desc,
      source: 'Get on Board',
      language: 'es',
      publishedAt: attr.published_at ? new Date(attr.published_at * 1000).toISOString() : new Date().toISOString()
    };
  });
}

async function fetchRemotive(fetchImpl) {
  const data = await fetchTextOrJson('https://remotive.com/api/remote-jobs?category=software-dev', true, fetchImpl);
  if (!data || !Array.isArray(data.jobs)) return [];

  return data.jobs
    .filter((item) => item.title)
    .map((item) => {
      const atsUrl = extractEmbeddedAtsUrl(item.description || '');
      const loc = item.candidate_required_location || 'Worldwide';
      return {
        id: `remotive_${item.id}`,
        title: item.title,
        company: item.company_name || 'Remotive Company',
        url: item.url,
        atsUrl: atsUrl || item.url,
        location: `Remote (${loc})`,
        countries: [loc],
        isRemote: true,
        description: item.description || '',
        source: 'Remotive',
        publishedAt: item.publication_date || new Date().toISOString()
      };
    });
}

async function fetchWorkingNomads(fetchImpl) {
  const data = await fetchTextOrJson('https://www.workingnomads.com/api/exposed_jobs/', true, fetchImpl);
  if (!Array.isArray(data)) return [];

  return data
    .filter((item) => item.title && /dev|engineer|frontend|backend|full/i.test(item.category_name || item.title))
    .slice(0, 60)
    .map((item) => {
      const atsUrl = extractEmbeddedAtsUrl(item.description || '');
      return {
        id: `wn_${Buffer.from(item.url || item.title).toString('base64url').slice(0, 16)}`,
        title: item.title,
        company: item.company_name || 'Working Nomads Company',
        url: item.url,
        atsUrl: atsUrl || item.url,
        location: `Remote (${item.location || 'Worldwide'})`,
        countries: [item.location || 'Worldwide'],
        isRemote: true,
        description: item.description || '',
        source: 'Working Nomads',
        publishedAt: item.pub_date || new Date().toISOString()
      };
    });
}

async function fetchJobicyLatam(fetchImpl) {
  const data = await fetchTextOrJson(
    'https://jobicy.com/api/v2/remote-jobs?count=50&geo=latam',
    true,
    fetchImpl
  );
  if (!data || !Array.isArray(data.jobs)) return [];

  return data.jobs
    .filter((item) => item.jobTitle)
    .map((item) => {
      const desc = item.jobDescription || item.jobExcerpt || '';
      const atsUrl = extractEmbeddedAtsUrl(desc);
      const geo = item.jobGeo || 'LATAM';
      return {
        id: `jobicy_${item.id}`,
        title: item.jobTitle,
        company: item.companyName || 'Jobicy Company',
        url: item.url,
        atsUrl: atsUrl || item.url,
        location: `Remote (${geo})`,
        countries: [geo],
        isRemote: true,
        description: desc,
        source: 'Jobicy',
        publishedAt: item.pubDate || new Date().toISOString()
      };
    });
}

async function fetchHimalayas(fetchImpl) {
  const data = await fetchTextOrJson('https://himalayas.app/jobs/api?limit=50', true, fetchImpl);
  if (!data || !Array.isArray(data.jobs)) return [];

  return data.jobs
    .filter((item) => item.title)
    .map((item) => {
      const desc = item.description || item.excerpt || '';
      const atsUrl = extractEmbeddedAtsUrl(desc) || extractEmbeddedAtsUrl(item.applicationLink || '');
      const restrictions = Array.isArray(item.locationRestrictions) && item.locationRestrictions.length > 0
        ? item.locationRestrictions
        : ['Worldwide'];
      const postUrl = item.applicationLink || item.guid || 'https://himalayas.app/jobs';

      return {
        id: `him_${Buffer.from(postUrl + item.title).toString('base64url').slice(0, 16)}`,
        title: item.title,
        company: item.companyName || 'Himalayas Company',
        url: postUrl,
        atsUrl: atsUrl || postUrl,
        location: `Remote (${restrictions.join(', ')})`,
        countries: restrictions,
        isRemote: true,
        description: desc,
        source: 'Himalayas',
        publishedAt: item.pubDate ? new Date(item.pubDate * 1000).toISOString() : new Date().toISOString()
      };
    });
}

export async function fetchAllBoardJobs(fetchImpl = globalThis.fetch) {
  const tasks = [
    fetchGetOnBoardCategory('programming', fetchImpl),
    fetchGetOnBoardCategory('web-development', fetchImpl),
    fetchGetOnBoardCategory('sysadmin-devops-qa', fetchImpl),
    fetchGetOnBoardCategory('ux-ui', fetchImpl),
    fetchRemotive(fetchImpl),
    fetchJobicyLatam(fetchImpl),
    fetchHimalayas(fetchImpl),
    fetchTextOrJson('https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss', false, fetchImpl)
      .then((xml) => (xml ? parseWwrRss(xml) : [])),
    fetchWorkingNomads(fetchImpl)
  ];

  const results = await Promise.allSettled(tasks);
  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}
