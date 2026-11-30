// -----------------------------------------------------------------------------
// Adaptador RemoteOK API (Empleos Remotos Globales / Inglés)
// -----------------------------------------------------------------------------

import { fetchWithFallback } from './corsProxy.js';

export async function fetchRemoteOkJobs() {
  const targetUrl = 'https://remoteok.com/api';
  const localProxy = '/api/remoteok';
  const data = await fetchWithFallback(targetUrl, localProxy);

  if (!Array.isArray(data)) {
    return [];
  }

  const normalized = [];
  for (const item of data) {
    if (!item.position) continue;

    const salaryStr = (item.salary_min && item.salary_min > 0)
      ? `$${item.salary_min.toLocaleString()} - $${item.salary_max.toLocaleString()} USD`
      : 'Salario a convenir';

    let targetPostUrl = item.apply_url || item.url || '';
    if (targetPostUrl && !targetPostUrl.startsWith('http')) {
      targetPostUrl = `https://remoteok.com${targetPostUrl.startsWith('/') ? '' : '/'}${targetPostUrl}`;
    }
    if (!targetPostUrl && item.id) {
      targetPostUrl = `https://remoteok.com/remote-jobs/${item.id}`;
    }

    normalized.push({
      id: `rok_${item.id || item.epoch || Math.random()}`,
      title: item.position || '',
      company: item.company || 'Empresa en RemoteOK',
      url: targetPostUrl || 'https://remoteok.com/remote-jobs',
      location: item.location || 'Remote (Worldwide)',
      isRemote: true,
      salary: salaryStr,
      tags: Array.isArray(item.tags) ? item.tags : [],
      description: item.description || '',
      source: 'RemoteOK',
      language: 'en',
      date: item.date || new Date().toISOString()
    });
  }

  return normalized;
}
