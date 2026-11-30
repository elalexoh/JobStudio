# Plan Técnico: Pipeline Automatizado v2 con Gemma Local y Compilador de CV Dinámico

- **Spec Asociada**: `specs/03-gemma-cv-pipeline/spec.md`
- **Fecha**: 2026-11-23

---

## 1. Arquitectura y Diseño de Solución

### Enfoque Técnico
El proyecto evoluciona de una SPA pura en Vite/Vue 3 a una **arquitectura híbrida local (Node.js Backend + Vue 3 Frontend)** manteniendo el stack existente (`ESM`, `Vite`, `Vue 3`, `Pinia`, `Vitest`) sin introducir frameworks pesados innecesarios:

1. **Backend Local (`server/`)**:
   - Servidor HTTP ligero en Node.js (`http` nativo o `express` mínimo) escuchando en `http://localhost:3001` (proxeado desde Vite en `/api/local/*`).
   - Lee variables de entorno desde `.env` (`dotenv`).
   - Ejecuta ingesta multi-fuente sin bloqueos CORS, aplica compuerta `< 24h` + pre-filtro determinista, invoca a **Gemma local** (`http://localhost:1234/v1/chat/completions`), compila PDFs con **Playwright** (o Puppeteer) y persiste en `data/jobs_db.json`.
2. **Separación Lógica Pura vs. I/O**:
   - **Lógica Pura (100% testeable sin red ni disco)**:
     - `server/filters/preFilter.js`: Compuerta `< 24h`, detección de red flags en `title` + `location` + `description`, normalización de URL canónica y deduplicación.
     - `server/llm/htmlSanitizer.js`: Limpieza de HTML a texto plano estructurado y truncado inteligente.
     - `server/llm/schemaValidator.js`: Extracción segura y validación estricta del JSON devuelto por Gemma.
     - `server/cv/templateRenderer.js`: Fusión de `master_cv.json` + `cv_adaptation` en HTML/CSS de 1 columna ATS-friendly.
   - **Adaptadores / I/O**:
     - `server/ingestors/*`: Fetchers para Greenhouse, Lever, Ashby, Get on Board, Remotive, We Work Remotely y Working Nomads.
     - `server/llm/gemmaClient.js`: Cliente `fetch` hacia endpoint OpenAI-compatible con timeout y 1 reintento ante JSON inválido.
     - `server/cv/pdfCompiler.js`: Renderizado HTML -> PDF con Playwright Chromium headless.
     - `server/db/jobRepository.js`: Lectura/escritura atómica de `data/jobs_db.json`.
3. **Frontend (`src/`)**:
   - `src/stores/jobStore.js` sincroniza con `/api/local/jobs`, `/api/local/pipeline/run`, `/api/local/jobs/:id/state` y `/api/local/jobs/:id/compile-cv`.
   - Mantiene compatibilidad con modo offline/fixtures si el backend local no está levantado.

### Flujo de Datos
```text
[UI Vue 3 / CLI] ──POST /api/local/pipeline/run──► [Pipeline Orchestrator]
                                                          │
   ┌──────────────────────────────────────────────────────┘
   ▼
1. Ingestors (Greenhouse, Lever, Ashby, GetOnBrd, Remotive, WWR, WorkingNomads)
   │  + Extractor de links ATS embebidos en descripciones
   ▼
2. preFilter.js (< 24h + red flags en description + deduplicación)
   │  ──► Descartadas guardadas con discard_reason (sin gastar tokens)
   ▼
3. htmlSanitizer.js -> gemmaClient.js (gemma-4-e4b @ localhost:1234/v1) -> schemaValidator.js
   │  ──► Estado: Scored_by_Gemma
   ▼
4. Si score > 75 && remote_verdict !== 'RESTRICTED':
   templateRenderer.js + pdfCompiler.js -> output/cv/<slug>.pdf
   │  ──► Estado: CV_Adapted
   ▼
5. jobRepository.js -> data/jobs_db.json -> UI (PDF + Outreach 3 líneas + Estados)
```

---

## 2. Archivos a Crear / Modificar

| Archivo | Acción | Responsabilidad |
| :--- | :--- | :--- |
| `.env.example` | Crear | Plantilla de configuración (`LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`, `LLM_TIMEOUT_MS`, `PORT`, `MAX_JOB_AGE_HOURS`) |
| `data/master_cv.json` | Crear | CV maestro estructurado en inglés con logros reales verificados (Orixzone, Turpial, Jirehpro, etc.) e Inglés B1 |
| `data/ats_watchlist.json` | Crear | Lista inicial de empresas remote-first / LATAM-friendly para Greenhouse, Lever y Ashby |
| `server/index.js` | Crear | Servidor API local (`/api/local/*`) y arranque de pipeline |
| `server/config/env.js` | Crear | Carga y validación de variables `.env` |
| `server/db/jobRepository.js` | Crear | Persistencia atómica en `data/jobs_db.json` y transiciones de estado |
| `server/filters/preFilter.js` | Crear | Filtro `< 24h`, red flags en descripción, canonicalUrl y deduplicación |
| `server/ingestors/atsIngestor.js` | Crear | Adaptadores para Greenhouse, Lever, Ashby y extractor de URLs ATS |
| `server/ingestors/boardsIngestor.js` | Crear | Adaptadores server-side para Get on Board (multi-categoría), Remotive, WWR (RSS) y Working Nomads |
| `server/llm/htmlSanitizer.js` | Crear | Conversión de HTML sucio a texto limpio estructurado con límite de caracteres |
| `server/llm/schemaValidator.js` | Crear | Validación y normalización estricta de la respuesta JSON de Gemma |
| `server/llm/gemmaClient.js` | Crear | Cliente HTTP OpenAI-compatible para LM Studio / Ollama con prompt anti-alucinación |
| `server/cv/templateRenderer.js` | Crear | Generador de HTML/CSS de 1 columna ATS-friendly a partir de `master_cv.json` + `cv_adaptation` |
| `server/cv/pdfCompiler.js` | Crear | Compilador HTML -> PDF en `output/cv/` usando Playwright |
| `server/pipeline/runPipeline.js` | Crear | Orquestador completo: Ingesta -> PreFiltro -> Gemma -> PDF -> Persistencia |
| `src/stores/jobStore.js` | Modificar | Conectar acciones al backend local `/api/local/*`, nuevos estados y filtro `< 24h` |
| `src/components/SearchFilters.vue` | Modificar | Añadir filtro de frescura (`< 24h`, `< 48h`, `Todas`) y pestañas/estados del pipeline v2 |
| `src/components/JobDetailDrawer.vue` | Modificar | Mostrar veredicto de Gemma, `red_flags`, `missing_keywords`, botón de descarga PDF y pitch de 3 líneas |
| `vite.config.js` | Modificar | Añadir proxy `/api/local` -> `http://localhost:3001` y `/output/cv` |
| `package.json` | Modificar | Añadir scripts (`server`, `dev:full`, `pipeline`) y dependencias (`dotenv`, `playwright`) |
| `tests/unit/preFilter.spec.js` | Crear | Pruebas unitarias de `< 24h`, red flags en descripción y deduplicación |
| `tests/unit/gemmaClient.spec.js` | Crear | Pruebas de sanitización, validación de esquema JSON y mocks de LM Studio |
| `tests/unit/cvRenderer.spec.js` | Crear | Pruebas de fusión `master_cv.json` + `cv_adaptation` sin alucinaciones |

---

## 3. Contratos, Modelos e Interfaces

### 3.1 Modelo de Vacante Persistida (`data/jobs_db.json`)
```javascript
/**
 * @typedef {'Scraped'|'Scored_by_Gemma'|'CV_Adapted'|'Applied'|'Outreach_Sent'|'Interview'|'Discarded'} JobState
 */
{
  id: 'greenhouse_acme_12345',
  canonicalUrl: 'https://boards.greenhouse.io/acme/jobs/12345',
  dedupeKey: 'acme::senior-angular-engineer',
  title: 'Senior Angular & Python Engineer',
  company: 'Acme Corp',
  source: 'Greenhouse', // 'Greenhouse' | 'Lever' | 'Ashby' | 'Get on Board' | 'Remotive' | 'We Work Remotely' | 'Working Nomads'
  atsUrl: 'https://boards.greenhouse.io/acme/jobs/12345',
  publishedAt: '2026-11-23T10:00:00.000Z',
  scrapedAt: '2026-11-23T15:00:00.000Z',
  state: 'CV_Adapted',
  discardReason: null,
  cleanDescription: '...',
  gemmaAnalysis: {
    score: 84,
    language: 'en',
    remote_verdict: 'LATAM_ELIGIBLE',
    red_flags: [],
    matched_keywords: ['Angular', 'TypeScript', 'RxJS', 'Python', 'Flask'],
    missing_keywords: ['NgRx'],
    cv_adaptation: { /* ... */ },
    outreach_pitch_3_lines: '...'
  },
  cvPdfPath: 'output/cv/acme-corp_senior-angular-python-engineer_20261123.pdf',
  notes: '',
  history: [
    { state: 'Scraped', at: '...' },
    { state: 'Scored_by_Gemma', at: '...' },
    { state: 'CV_Adapted', at: '...' }
  ]
}
```

### 3.2 Endpoints API Local (`server/index.js`)
- `GET /api/local/health` -> Verifica estado del servidor y conectividad con `LLM_BASE_URL`.
- `GET /api/local/jobs` -> Retorna vacantes persistidas y estadísticas por estado.
- `POST /api/local/pipeline/run` -> Ejecuta ingesta + `< 24h` + Gemma + compilación PDF (`score > 75`).
- `PATCH /api/local/jobs/:id/state` -> Actualiza estado (`Applied`, `Outreach_Sent`, `Interview`, `Discarded`) y `notes`.
- `POST /api/local/jobs/:id/compile-cv` -> Fuerza compilación/recompilación manual de PDF para una vacante.

---

## 4. Estrategia de Pruebas y Mocks (Obligatorio)
- **Mocks / Fakes requeridos**:
  - `fetchMock` (`vi.fn()`) simulando respuestas OpenAI-compatible de LM Studio (`gemma-4-e4b`) incluyendo: respuesta válida, JSON envuelto en markdown ` ```json `, JSON corrupto y timeout.
  - Fixtures JSON/HTML para respuestas de Greenhouse, Lever, Ashby y WWR RSS en `tests/fixtures/`.
  - Fake en memoria / archivo temporal para `jobRepository.js`.
- **Casos de prueba unitarios (Vitest)**:
  1. `preFilter.spec.js`: Rechaza vacantes `> 24h`; rechaza `"W2 only"` / `"US work authorization"` dentro de `description`; normaliza URLs quitando `utm_source`; deduplica ofertas idénticas entre Remotive y Greenhouse.
  2. `gemmaClient.spec.js`: `htmlSanitizer` elimina HTML conservando texto legible y respeta límite de caracteres; `schemaValidator` valida rangos (`0 <= score <= 100`) y campos obligatorios; `gemmaClient` reintenta una vez ante JSON inválido y degrada a `Scraped` si falla LM Studio.
  3. `cvRenderer.spec.js`: Verifica que el HTML generado es de 1 sola columna, contiene los logros reales de `master_cv.json` (Orixzone, Turpial, Jirehpro) y prioriza los bullets devueltos por Gemma.
- **Verificación de integración**:
  - Ejecutar `.\test.cmd` tras cada fase.
  - Prueba end-to-end local contra LM Studio corriendo `gemma-4-e4b` en `http://localhost:1234/v1` verificando un PDF generado en `output/cv/`.

---

## 5. Riesgos y Consideraciones Técnicas
- **Latencia de modelo local (`gemma-4-e4b`)**: Evaluar 50 vacantes secuencialmente puede tomar varios minutos. **Mitigación**: La compuerta `< 24h` + pre-filtro determinista reduce drásticamente el volumen antes de llegar a Gemma, y el pipeline procesa con concurrencia controlada (`concurrency = 1` para no saturar VRAM local) guardando progreso incremental en `jobs_db.json`.
- **Ventana de contexto en `4b`**: Descripciones muy largas degradan la calidad del JSON. **Mitigación**: Truncado inteligente a ~3,500 caracteres tras sanitizar HTML + `temperature: 0.1` + `response_format` cuando el servidor lo soporte.
- **Descarga de Chromium en Playwright**: Requiere `npx playwright install chromium` una única vez (aprox. ~150 MB). Se documentará en `README.md` y script de setup.
