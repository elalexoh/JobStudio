import { describe, it, expect } from 'vitest';
import {
  preFilterJobs,
  normalizeCanonicalUrl,
  detectHardRedFlag,
  checkFreshness
} from '../../server/filters/preFilter.js';
import { extractEmbeddedAtsUrl } from '../../server/ingestors/atsIngestor.js';

describe('preFilter (<24h, red flags en descripción y deduplicación)', () => {
  const nowMs = new Date('2026-11-23T15:00:00.000Z').getTime();

  it('normaliza URLs canónicas eliminando parámetros utm_*', () => {
    const clean = normalizeCanonicalUrl('https://boards.greenhouse.io/acme/jobs/1001/?utm_source=linkedin&ref=123');
    expect(clean).toBe('https://boards.greenhouse.io/acme/jobs/1001');
  });

  it('descarta vacantes con más de 24 horas de antigüedad', () => {
    const oldRes = checkFreshness('2026-11-21T10:00:00.000Z', 24, nowMs);
    expect(oldRes.fresh).toBe(false);

    const freshRes = checkFreshness('2026-11-23T10:00:00.000Z', 24, nowMs);
    expect(freshRes.fresh).toBe(true);
  });

  it('detecta red flags geográficos/legales ocultos en la descripción', () => {
    const flag = detectHardRedFlag({
      title: 'Senior Vue.js Engineer',
      location: 'Remote',
      isRemote: true,
      description: 'Great opportunity. Must be authorized to work in the US. W2 only.'
    });
    expect(flag).toMatch(/Restricción geográfica\/legal/i);
  });

  it('deduplica por canonicalUrl y dedupeKey y filtra el lote', () => {
    const raw = [
      {
        id: '1',
        title: 'Senior Angular Engineer',
        company: 'Acme',
        url: 'https://boards.greenhouse.io/acme/jobs/1?utm_source=wwr',
        location: 'Remote - LATAM',
        isRemote: true,
        description: 'Angular Signals and Python Flask',
        publishedAt: '2026-11-23T12:00:00.000Z'
      },
      {
        id: '2',
        title: 'Senior Angular Engineer',
        company: 'Acme',
        url: 'https://boards.greenhouse.io/acme/jobs/1',
        location: 'Remote - LATAM',
        isRemote: true,
        description: 'Duplicate from another board',
        publishedAt: '2026-11-23T12:00:00.000Z'
      },
      {
        id: '3',
        title: 'Old Python Dev',
        company: 'OldCorp',
        url: 'https://example.com/3',
        location: 'Remote',
        isRemote: true,
        description: 'Python Django',
        publishedAt: '2026-11-20T12:00:00.000Z'
      }
    ];

    const res = preFilterJobs(raw, { maxAgeHours: 24, nowMs });
    expect(res.accepted).toHaveLength(1);
    expect(res.discarded).toHaveLength(1);
    expect(res.stats.duplicates).toBe(1);
  });

  it('extrae enlaces ATS directos embebidos en descripciones', () => {
    const ats = extractEmbeddedAtsUrl('Apply here: https://boards.greenhouse.io/acme/jobs/9999.');
    expect(ats).toBe('https://boards.greenhouse.io/acme/jobs/9999');
  });

  it('descarta roles fuera de perfil técnico como Customer Success o Transformation Owner', () => {
    const res = preFilterJobs(
      [
        {
          id: 'non-dev-1',
          title: 'Customer Success Architect, NEUR',
          company: 'GitLab',
          url: 'https://boards.greenhouse.io/gitlab/jobs/1',
          location: 'Remote',
          isRemote: true,
          description: 'Customer success and Python',
          publishedAt: '2026-11-23T12:00:00.000Z'
        },
        {
          id: 'non-dev-2',
          title: 'AI Transformation Owner, CRO',
          company: 'GitLab',
          url: 'https://boards.greenhouse.io/gitlab/jobs/2',
          location: 'Remote',
          isRemote: true,
          description: 'Revenue operations',
          publishedAt: '2026-11-23T12:00:00.000Z'
        }
      ],
      { maxAgeHours: 24, nowMs }
    );
    expect(res.accepted).toHaveLength(0);
    expect(res.discarded).toHaveLength(2);
  });

  it('permite hasta 72h en vacantes en español y mantiene 24h en inglés', () => {
    const res = preFilterJobs(
      [
        {
          id: 'es-48h',
          title: 'Desarrollador Full Stack Angular y Python',
          company: 'LatamTech',
          url: 'https://www.getonbrd.com/jobs/latamtech-dev',
          location: 'Remoto (LATAM)',
          isRemote: true,
          language: 'es',
          description: 'Experiencia en Angular y Python Flask',
          publishedAt: '2026-11-21T15:00:00.000Z'
        },
        {
          id: 'en-48h',
          title: 'Senior Angular Engineer',
          company: 'USCorp',
          url: 'https://example.com/en-48h',
          location: 'Remote',
          isRemote: true,
          language: 'en',
          description: 'Angular and TypeScript',
          publishedAt: '2026-11-21T15:00:00.000Z'
        }
      ],
      { maxAgeHours: 24, maxAgeHoursEs: 72, nowMs }
    );
    expect(res.accepted).toHaveLength(1);
    expect(res.accepted[0].id).toBe('es-48h');
    expect(res.discarded).toHaveLength(1);
  });
});
