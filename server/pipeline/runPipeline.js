import fs from 'node:fs/promises';
import path from 'node:path';
import { preFilterJobs } from '../filters/preFilter.js';
import { fetchAllAtsJobs } from '../ingestors/atsIngestor.js';
import { fetchAllBoardJobs } from '../ingestors/boardsIngestor.js';
import { sanitizeJobHtml } from '../llm/htmlSanitizer.js';
import { GemmaClient } from '../llm/gemmaClient.js';
import { compileCvPdf } from '../cv/pdfCompiler.js';

async function readJsonFile(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Ejecuta la ingesta rápida y el pre-filtro determinista (<24h + red flags + stack).
 * No invoca al LLM en lote; la IA se ejecuta bajo demanda por vacante en el detalle.
 */
export async function runFullPipeline({ config, repository, fetchImpl = globalThis.fetch }) {
  const watchlist = await readJsonFile(path.join(config.dataDir, 'ats_watchlist.json'), {});

  const [atsJobs, boardJobs] = await Promise.all([
    fetchAllAtsJobs(watchlist, fetchImpl),
    fetchAllBoardJobs(fetchImpl)
  ]);

  const existingJobs = await repository.loadAll();
  const existingUrls = new Set(existingJobs.map((j) => j.canonicalUrl).filter(Boolean));
  const existingKeys = new Set(existingJobs.map((j) => j.dedupeKey).filter(Boolean));

  const { accepted, discarded, stats } = preFilterJobs([...atsJobs, ...boardJobs], {
    maxAgeHours: config.maxJobAgeHours,
    existingUrls,
    existingKeys
  });

  const preparedAccepted = accepted.map((job) => ({
    ...job,
    cleanDescription: sanitizeJobHtml(job.description || ''),
    scrapedAt: new Date().toISOString()
  }));

  console.log(
    `[Pipeline] Ingestadas: ${stats.totalInput} | Aptas (<${config.maxJobAgeHours}h + stack): ${preparedAccepted.length} | Descartadas: ${stats.discarded}`
  );

  const allStored = await repository.upsertJobs([...preparedAccepted, ...discarded]);

  return {
    summary: {
      ...stats,
      accepted: preparedAccepted.length,
      totalInDb: allStored.length
    }
  };
}

/**
 * Evalúa una única vacante con Gemma local bajo demanda y compila su CV PDF si score > minPdfScore.
 */
export async function evaluateSingleJobWithGemma({ jobId, config, repository, gemmaClient = null }) {
  const masterCv = await readJsonFile(path.join(config.dataDir, 'master_cv.json'), null);
  if (!masterCv) {
    throw new Error('No se encontró data/master_cv.json');
  }

  const jobs = await repository.loadAll();
  const job = jobs.find((j) => j.id === jobId);
  if (!job) return null;

  const llm = gemmaClient || new GemmaClient(config);
  const startMs = Date.now();
  console.log(`[LLM] Evaluando bajo demanda: ${job.title} @ ${job.company} (${config.llmModel} @ ${config.llmBaseUrl})`);
  const evalRes = await llm.evaluateJob(job, masterCv);
  const elapsedSec = ((Date.now() - startMs) / 1000).toFixed(1);

  if (!evalRes.ok) {
    console.warn(`[LLM] Falló en ${elapsedSec}s: ${evalRes.error}`);
    return repository.updateJobState(jobId, job.state || 'Scraped', {
      cleanDescription: evalRes.cleanDescription,
      llmError: evalRes.error,
      gemmaDebug: evalRes.debug
    });
  }

  console.log(`[LLM] Completado en ${elapsedSec}s -> Score: ${evalRes.analysis.score}% | Verdict: ${evalRes.analysis.remote_verdict}`);

  const analysis = evalRes.analysis;
  let nextState = 'Scored_by_Gemma';
  let cvPdfPath = job.cvPdfPath || null;
  let cvPdfPaths = job.cvPdfPaths || null;
  let pdfError = null;

  if (analysis.score > config.minPdfScore && analysis.remote_verdict !== 'RESTRICTED') {
    try {
      const compiled = await compileCvPdf(masterCv, { ...job, gemmaAnalysis: analysis }, config.outputCvDir);
      cvPdfPath = compiled.publicUrl;
      cvPdfPaths = { es: compiled.es.publicUrl, en: compiled.en.publicUrl };
      nextState = 'CV_Adapted';
    } catch (err) {
      pdfError = err.message;
    }
  }

  return repository.updateJobState(jobId, nextState, {
    cleanDescription: evalRes.cleanDescription,
    gemmaAnalysis: analysis,
    gemmaDebug: evalRes.debug,
    score: analysis.score,
    matchPercentage: analysis.score,
    matchedSkills: analysis.matched_keywords,
    cvPdfPath,
    cvPdfPaths,
    pdfError,
    llmError: null
  });
}
