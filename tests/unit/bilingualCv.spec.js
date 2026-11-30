import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { mount } from '@vue/test-utils';
import os from 'node:os';
import path from 'node:path';
import { validateGemmaAnalysis } from '../../server/llm/schemaValidator.js';
import { useJobStore } from '../../src/stores/jobStore.js';
import JobDetailDrawer from '../../src/components/JobDetailDrawer.vue';

const pdfCalls = [];
const mockPage = {
  setContent: vi.fn(async () => {}),
  pdf: vi.fn(async (opts) => {
    pdfCalls.push(opts.path);
  }),
  close: vi.fn(async () => {})
};
const mockBrowser = {
  newPage: vi.fn(async () => mockPage),
  close: vi.fn(async () => {})
};

vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn(async () => mockBrowser)
  }
}));

import { compileCvPdf } from '../../server/cv/pdfCompiler.js';

describe('CV Bilingüe (Español e Inglés)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    pdfCalls.length = 0;
    vi.clearAllMocks();
  });

  it('RN-01: validateGemmaAnalysis normaliza cv_adaptation_es y cv_adaptation_en', () => {
    const result = validateGemmaAnalysis({
      score: 88,
      language: 'es',
      remote_verdict: 'LATAM_ELIGIBLE',
      cv_adaptation_es: {
        target_title: 'Ingeniero Full Stack',
        custom_summary: 'Resumen en español',
        prioritized_skills: ['Python', 'Vue 3'],
        experience_bullet_overrides: [{ company: 'Orixzone', bullets: ['Bullet ES'] }]
      },
      cv_adaptation_en: {
        target_title: 'Full Stack Engineer',
        custom_summary: 'Summary in English',
        prioritized_skills: ['Python', 'Vue 3'],
        experience_bullet_overrides: [{ company: 'Orixzone', bullets: ['Bullet EN'] }]
      }
    });

    expect(result.cv_adaptation_es.target_title).toBe('Ingeniero Full Stack');
    expect(result.cv_adaptation_en.target_title).toBe('Full Stack Engineer');
    expect(result.cv_adaptation.target_title).toBe('Ingeniero Full Stack');
  });

  it('RN-01: validateGemmaAnalysis hace fallback seguro con formato legacy cv_adaptation', () => {
    const result = validateGemmaAnalysis({
      score: 80,
      language: 'en',
      remote_verdict: 'GLOBAL',
      cv_adaptation: {
        target_title: 'Backend Engineer',
        custom_summary: 'Legacy summary',
        prioritized_skills: ['Django']
      }
    });

    expect(result.cv_adaptation_es.target_title).toBe('Backend Engineer');
    expect(result.cv_adaptation_en.target_title).toBe('Backend Engineer');
  });

  it('RN-02: compileCvPdf genera ambos PDFs (_es.pdf y _en.pdf) en una sola sesión Playwright', async () => {
    const masterCv = {
      basics: { name: 'Demo Dev', title: 'Full Stack', email: 'demo@example.com', links: {} },
      skills: {},
      experience: []
    };
    const job = {
      company: 'Acme Corp',
      title: 'Senior Vue Engineer',
      language: 'es',
      gemmaAnalysis: {
        language: 'es',
        cv_adaptation_es: { target_title: 'Ingeniero Vue', custom_summary: 'ES' },
        cv_adaptation_en: { target_title: 'Vue Engineer', custom_summary: 'EN' }
      }
    };

    const outputDir = path.join(os.tmpdir(), 'jobs-studio-bilingual-test');
    const res = await compileCvPdf(masterCv, job, outputDir);

    expect(pdfCalls.length).toBe(2);
    expect(pdfCalls[0]).toMatch(/_es\.pdf$/);
    expect(pdfCalls[1]).toMatch(/_en\.pdf$/);
    expect(res.es.publicUrl).toMatch(/^\/output\/cv\/.*_es\.pdf$/);
    expect(res.en.publicUrl).toMatch(/^\/output\/cv\/.*_en\.pdf$/);
    expect(res.publicUrl).toBe(res.es.publicUrl);
    expect(mockBrowser.close).toHaveBeenCalledTimes(1);
  });

  it('RN-04: JobDetailDrawer muestra ambos botones de descarga (ES y EN) cuando existe cvPdfPaths', () => {
    const store = useJobStore();
    store.localServerEnabled = true;
    store.isDrawerOpen = true;
    store.selectedJob = {
      id: 'job-1',
      title: 'Full Stack Developer',
      company: 'Acme',
      location: 'Remote',
      salary: '$4k',
      language: 'en',
      matchPercentage: 90,
      matchedSkills: ['vue'],
      description: '<p>Desc</p>',
      cvPdfPaths: {
        es: '/output/cv/acme_full-stack_es.pdf',
        en: '/output/cv/acme_full-stack_en.pdf'
      }
    };

    const wrapper = mount(JobDetailDrawer);
    const links = wrapper.findAll('.gemma-panel a.btn--primary');
    const texts = links.map((a) => a.text());

    expect(texts).toContain('📄 CV Español (PDF)');
    expect(texts).toContain('📄 CV English (PDF)');
  });
});
