// -----------------------------------------------------------------------------
// Adaptador Get on Board API (Empleos Tech LATAM / Español)
// -----------------------------------------------------------------------------

import { fetchWithFallback } from './corsProxy.js';

const KNOWN_LOCATIONS = new Set([
  'remote', 'remoto', 'santiago', 'lima', 'bogota', 'mexico', 'caracas',
  'valencia', 'chile', 'colombia', 'argentina', 'peru', 'montevideo', 'panama', 'quito'
]);

/**
 * Extrae y formatea el nombre de la empresa a partir del slug de Get on Board.
 * En Get on Board el slug sigue la convención: <cargo>-<empresa>-<ciudad_o_modalidad>
 */
export function extractCompanyFromSlug(slug = '') {
  if (!slug || typeof slug !== 'string') return '';

  const parts = slug.split('-').filter(Boolean);
  if (parts.length < 2) return '';

  const lastPart = parts[parts.length - 1].toLowerCase();
  let companyRaw = '';

  if (KNOWN_LOCATIONS.has(lastPart) && parts.length >= 3) {
    const penult = parts[parts.length - 2].toLowerCase();
    // Caso de dominios web (ej. empresa-com-remote -> Empresa.com)
    if (penult === 'com' && parts.length >= 4) {
      companyRaw = `${parts[parts.length - 3]}.com`;
    } else {
      companyRaw = parts[parts.length - 2];
    }
  } else {
    companyRaw = parts[parts.length - 1];
  }

  if (!companyRaw) return '';

  // Formatear capitalización (ej: '23people' -> '23people', 'hostop' -> 'Hostop')
  if (companyRaw.includes('.')) {
    const [name, ext] = companyRaw.split('.');
    return `${name.charAt(0).toUpperCase() + name.slice(1)}.${ext}`;
  }

  return companyRaw.charAt(0).toUpperCase() + companyRaw.slice(1);
}

export async function fetchGetOnBrdJobs() {
  const targetUrl = 'https://www.getonbrd.com/api/v0/categories/programming/jobs';
  const localProxy = '/api/getonbrd/categories/programming/jobs';
  const response = await fetchWithFallback(targetUrl, localProxy);

  if (!response || !Array.isArray(response.data)) {
    return [];
  }

  const normalized = [];
  for (const item of response.data) {
    const attr = item.attributes || {};
    const tagsData = attr.tags?.data || [];
    const tagsList = tagsData.map(t => t.id || t.attributes?.name || '').filter(Boolean);

    const isRemote = (attr.remote === true || attr.remote_modality === 'fully_remote') &&
                     attr.remote_modality !== 'hybrid' &&
                     attr.remote_modality !== 'no_remote';
    const modalityLabel = attr.remote_modality === 'hybrid' ? 'Híbrido' : 'Presencial';
    const locationStr = isRemote 
      ? `Remoto (${attr.remote_zone || 'LATAM / Global'})`
      : `${attr.city || ''} ${attr.country || ''} (${modalityLabel})`.trim();

    const salaryStr = (attr.min_salary && attr.max_salary)
      ? `$${attr.min_salary.toLocaleString()} - $${attr.max_salary.toLocaleString()} USD`
      : 'Salario a convenir';

    // Resolver URL exacta de la vacante (sin /programming/)
    const directUrl = item.links?.public_url || attr.links?.public_url;
    const postUrl = (directUrl && directUrl.startsWith('http'))
      ? directUrl
      : (item.id ? `https://www.getonbrd.com/jobs/${item.id}` : 'https://www.getonbrd.com/jobs/programming');

    // Extraer el nombre real de la empresa del slug
    const extractedCompany = extractCompanyFromSlug(item.id);
    const companyFinal = extractedCompany || 'Empresa Contratante';

    normalized.push({
      id: `gob_${item.id}`,
      title: attr.title || '',
      company: companyFinal,
      url: postUrl,
      location: locationStr,
      countries: attr.countries || (attr.country ? [attr.country] : []),
      remoteZone: attr.remote_zone || '',
      remoteModality: attr.remote_modality || '',
      isRemote,
      salary: salaryStr,
      tags: tagsList,
      description: `${attr.description_headline || ''}\n\n${attr.description || ''}`,
      source: 'Get on Board',
      language: 'es',
      date: attr.published_at ? new Date(attr.published_at * 1000).toISOString() : new Date().toISOString()
    });
  }

  return normalized;
}
