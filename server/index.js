import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { loadEnvConfig } from './config/env.js';
import { JobRepository } from './db/jobRepository.js';
import { GemmaClient } from './llm/gemmaClient.js';
import { compileCvPdf } from './cv/pdfCompiler.js';
import { runFullPipeline, evaluateSingleJobWithGemma } from './pipeline/runPipeline.js';

const config = loadEnvConfig();
const repository = new JobRepository(path.join(config.dataDir, 'jobs_db.json'));
const gemmaClient = new GemmaClient(config);

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf-8'));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const url = new URL(req.url, `http://localhost:${config.port}`);

  try {
    if (req.method === 'GET' && url.pathname === '/') {
      return sendJson(res, 200, {
        ok: true,
        service: 'Job Matcher Local Server',
        ui: 'http://localhost:3000',
        endpoints: [
          'GET /api/local/health',
          'GET /api/local/jobs',
          'POST /api/local/pipeline/run',
          'PATCH /api/local/jobs/:id/state',
          'POST /api/local/jobs/:id/compile-cv'
        ]
      });
    }

    // Servir PDFs generados
    if (req.method === 'GET' && url.pathname.startsWith('/output/cv/')) {
      const fileName = path.basename(url.pathname);
      const pdfPath = path.join(config.outputCvDir, fileName);
      const fileBuffer = await fs.readFile(pdfPath);
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName}"`
      });
      return res.end(fileBuffer);
    }

    if (req.method === 'GET' && url.pathname === '/api/local/health') {
      const llmStatus = await gemmaClient.checkHealth();
      return sendJson(res, 200, {
        ok: true,
        llm: {
          baseUrl: config.llmBaseUrl,
          model: config.llmModel,
          ...llmStatus
        }
      });
    }

    if (req.method === 'GET' && url.pathname === '/api/local/jobs') {
      const jobs = await repository.loadAll();
      return sendJson(res, 200, { jobs });
    }

    if (req.method === 'POST' && url.pathname === '/api/local/pipeline/run') {
      const result = await runFullPipeline({ config, repository });
      return sendJson(res, 200, result);
    }

    const gemmaMatch = url.pathname.match(/^\/api\/local\/jobs\/([^/]+)\/evaluate-gemma$/);
    if (req.method === 'POST' && gemmaMatch) {
      const jobId = decodeURIComponent(gemmaMatch[1]);
      const updated = await evaluateSingleJobWithGemma({ jobId, config, repository, gemmaClient });
      if (!updated) return sendJson(res, 404, { error: 'Vacante no encontrada' });
      return sendJson(res, 200, { job: updated });
    }

    const stateMatch = url.pathname.match(/^\/api\/local\/jobs\/([^/]+)\/state$/);
    if (req.method === 'PATCH' && stateMatch) {
      const jobId = decodeURIComponent(stateMatch[1]);
      const body = await readBody(req);
      const updated = await repository.updateJobState(jobId, body.state, {
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
        ...(body.discardReason !== undefined ? { discardReason: body.discardReason } : {})
      });
      if (!updated) return sendJson(res, 404, { error: 'Vacante no encontrada' });
      return sendJson(res, 200, { job: updated });
    }

    const compileMatch = url.pathname.match(/^\/api\/local\/jobs\/([^/]+)\/compile-cv$/);
    if (req.method === 'POST' && compileMatch) {
      const jobId = decodeURIComponent(compileMatch[1]);
      const jobs = await repository.loadAll();
      const job = jobs.find((j) => j.id === jobId);
      if (!job) return sendJson(res, 404, { error: 'Vacante no encontrada' });

      const masterCvRaw = await fs.readFile(path.join(config.dataDir, 'master_cv.json'), 'utf-8');
      const masterCv = JSON.parse(masterCvRaw);
      const compiled = await compileCvPdf(masterCv, job, config.outputCvDir);
      const cvPdfPaths = { es: compiled.es.publicUrl, en: compiled.en.publicUrl };
      const updated = await repository.updateJobState(jobId, 'CV_Adapted', {
        cvPdfPath: compiled.publicUrl,
        cvPdfPaths,
        pdfError: null
      });
      return sendJson(res, 200, { job: updated, pdfUrl: compiled.publicUrl, pdfUrls: cvPdfPaths });
    }

    return sendJson(res, 404, { error: 'Endpoint no encontrado' });
  } catch (err) {
    console.error('[Server Error]', err);
    return sendJson(res, 500, { error: err.message });
  }
});

server.listen(config.port, () => {
  console.log(`Job Matcher Local Server escuchando en http://localhost:${config.port}`);
  console.log(`Gemma endpoint configurado: ${config.llmBaseUrl} (${config.llmModel})`);
});
