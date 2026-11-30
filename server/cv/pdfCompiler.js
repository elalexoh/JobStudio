import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { renderAtsCvHtml } from './templateRenderer.js';

function toSafeSlug(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/**
 * Compila dos CVs adaptados en PDF (Español `_es.pdf` e Inglés `_en.pdf`, 1 columna ATS-friendly)
 * usando una sola sesión de Playwright Chromium.
 * @param {object} masterCv
 * @param {object} job
 * @param {string} outputDir
 */
export async function compileCvPdf(masterCv, job, outputDir) {
  await fs.mkdir(outputDir, { recursive: true });

  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const baseName = `${toSafeSlug(job.company)}_${toSafeSlug(job.title)}_${dateTag}`;
  const analysis = job.gemmaAnalysis || {};

  const variants = [
    {
      lang: 'es',
      fileName: `${baseName}_es.pdf`,
      adaptation: analysis.cv_adaptation_es || analysis.cv_adaptation || {}
    },
    {
      lang: 'en',
      fileName: `${baseName}_en.pdf`,
      adaptation: analysis.cv_adaptation_en || analysis.cv_adaptation || {}
    }
  ];

  const results = {};
  const browser = await chromium.launch({ headless: true });
  try {
    for (const v of variants) {
      const absPath = path.join(outputDir, v.fileName);
      const html = renderAtsCvHtml(masterCv, v.adaptation, v.lang);
      const page = await browser.newPage();
      try {
        await page.setContent(html, { waitUntil: 'load' });
        await page.pdf({
          path: absPath,
          format: 'Letter',
          printBackground: false
        });
      } finally {
        await page.close();
      }
      results[v.lang] = {
        fileName: v.fileName,
        absPath,
        publicUrl: `/output/cv/${v.fileName}`
      };
    }
  } finally {
    await browser.close();
  }

  const primaryLang = analysis.language === 'es' || job.language === 'es' ? 'es' : 'en';
  return {
    es: results.es,
    en: results.en,
    fileName: results[primaryLang].fileName,
    absPath: results[primaryLang].absPath,
    publicUrl: results[primaryLang].publicUrl
  };
}
