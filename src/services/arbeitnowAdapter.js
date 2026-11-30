// -----------------------------------------------------------------------------
// Adaptador Arbeitnow API (Empleos Tech Europa / Remotos)
// -----------------------------------------------------------------------------

import { fetchWithFallback } from './corsProxy.js';

export async function fetchArbeitnowJobs() {
  const targetUrl = 'https://www.arbeitnow.com/api/job-board-api';
  const localProxy = '/api/arbeitnow/job-board-api';
  const res = await fetchWithFallback(targetUrl, localProxy);

  if (!res || !Array.isArray(res.data)) {
    return [];
  }

  const normalized = [];
  for (const item of res.data) {
    if (!item.title) continue;

    let targetUrlFormatted = item.url || '';
    if (targetUrlFormatted && !targetUrlFormatted.startsWith('http')) {
      targetUrlFormatted = `https://www.arbeitnow.com${targetUrlFormatted.startsWith('/') ? '' : '/'}${targetUrlFormatted}`;
    }

    normalized.push({
      id: `abn_${item.slug || Math.random()}`,
      title: item.title || '',
      company: item.company_name || 'Empresa en Arbeitnow',
      url: targetUrlFormatted || 'https://www.arbeitnow.com/remote-jobs',
      location: item.remote ? 'Remote' : (item.location || 'No especificada'),
      isRemote: !!item.remote,
      salary: 'Salario a convenir',
      tags: Array.isArray(item.tags) ? item.tags : [],
      description: item.description || '',
      source: 'Arbeitnow',
      language: 'en',
      date: item.created_at ? new Date(item.created_at * 1000).toISOString() : new Date().toISOString()
    });
  }

  return normalized;
}
