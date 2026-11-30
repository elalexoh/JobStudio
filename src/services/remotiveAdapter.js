// -----------------------------------------------------------------------------
// Adaptador Remotive API (Empleos Remotos Globales / 100% Gratis para el Candidato)
// -----------------------------------------------------------------------------

import { fetchWithFallback } from './corsProxy.js';

export async function fetchRemotiveJobs() {
  const targetUrl = 'https://remotive.com/api/remote-jobs?category=software-dev';
  const localProxy = '/api/remotive/remote-jobs?category=software-dev';
  const data = await fetchWithFallback(targetUrl, localProxy);

  if (!data || !Array.isArray(data.jobs)) {
    return [];
  }

  const normalized = [];
  for (const item of data.jobs) {
    if (!item.title) continue;

    // Remotive indica los requisitos geográficos en candidate_required_location
    const requiredLocation = item.candidate_required_location || 'Worldwide';

    normalized.push({
      id: `remotive_${item.id}`,
      title: item.title || '',
      company: item.company_name || 'Empresa en Remotive',
      url: item.url || 'https://remotive.com',
      location: `Remoto (${requiredLocation})`,
      countries: [requiredLocation],
      isRemote: true,
      salary: item.salary || 'Salario a convenir',
      tags: Array.isArray(item.tags) ? item.tags : [],
      description: item.description || '',
      source: 'Remotive',
      language: 'en',
      date: item.publication_date || new Date().toISOString()
    });
  }

  return normalized;
}
