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
 * Compila un CV adaptado en PDF (1 columna ATS-friendly) usando Playwright Chromium.
 * @param {object} masterCv
 * @param {object} job
 * @param {string} outputDir
 */
export async function compileCvPdf(masterCv, job, outputDir) {
  await fs.mkdir(outputDir, { recursive: true });

  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const fileName = `${toSafeSlug(job.company)}_${toSafeSlug(job.title)}_${dateTag}.pdf`;
  const absPath = path.join(outputDir, fileName);
  const lang = job.gemmaAnalysis?.language || job.language || 'en';
  const html = renderAtsCvHtml(masterCv, job.gemmaAnalysis?.cv_adaptation || {}, lang);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({
      path: absPath,
      format: 'Letter',
      printBackground: false
    });
  } finally {
    await browser.close();
  }

  return {
    fileName,
    absPath,
    publicUrl: `/output/cv/${fileName}`
  };
}
