# Tareas: Pipeline Automatizado v2 con Gemma Local y Compilador de CV Dinámico

- **Spec**: `specs/03-gemma-cv-pipeline/spec.md`
- **Plan**: `specs/03-gemma-cv-pipeline/plan.md`

## Leyenda de Estado
- `[ ]` Pendiente
- `[/]` En progreso
- `[x]` Completada

---

## Fase 1: Preparación, Datos Base, Configuración y Mocks
- [x] **T01**: Crear `.env.example`, `.env` (ignorado en `.gitignore`) y `server/config/env.js` para configurar `LLM_BASE_URL=http://localhost:1234/v1`, `LLM_MODEL=gemma-4-e4b`, `LLM_API_KEY`, `LLM_TIMEOUT_MS`, `PORT=3001` y `MAX_JOB_AGE_HOURS=24`. Instalar `dotenv` y `playwright` en `package.json`.
- [x] **T02**: Crear `data/master_cv.json` en inglés con la experiencia real verificada de Frederick Gonzalez (Orixzone, Turpial Development, Jirehpro, Alphas.Technology, Doover Network, Oruga Studio; UNEXCA Ingeniería en Informática; Inglés B1) y `data/ats_watchlist.json` con empresas remote-first / LATAM-friendly en Greenhouse, Lever y Ashby.
- [x] **T03**: Crear fixtures de prueba en `tests/fixtures/` (`greenhouse.json`, `lever.json`, `ashby.json`, `wwr.xml`, `gemma_responses.json`) para aislar tests unitarios sin red ni modelo local activo.

## Fase 2: Filtros, Persistencia y Cliente Gemma Local
- [x] **T04**: Implementar `server/filters/preFilter.js` con compuerta estricta `< 24h` (`maxAgeHours`), detección de *red flags* geográficos/legales dentro de `title`, `location` y `description` (`W2 only`, `US work authorization`, `no visa sponsorship`, etc.), normalización de `canonicalUrl` y deduplicación por URL/hash.
- [x] **T05**: Implementar `server/db/jobRepository.js` para lectura/escritura atómica en `data/jobs_db.json` y gestión de la máquina de estados (`Scraped` -> `Scored_by_Gemma` -> `CV_Adapted` -> `Applied` -> `Outreach_Sent` -> `Interview` | `Discarded`).
- [x] **T06**: Implementar `server/llm/htmlSanitizer.js` (limpieza de HTML a texto estructurado con truncado a ~3,500 car.) y `server/llm/schemaValidator.js` (extracción y validación estricta de JSON).
- [x] **T07**: Implementar `server/llm/gemmaClient.js` contra `/v1/chat/completions` con prompt anti-alucinación basado en `data/master_cv.json`, timeout configurable, 1 reintento ante JSON inválido y degradación segura a `Scraped`.

## Fase 3: Ingestores Nicho, Compilador PDF y Servidor Local
- [x] **T08**: Implementar `server/ingestors/atsIngestor.js` (Greenhouse, Lever, Ashby + extractor de URLs ATS embebidas) y `server/ingestors/boardsIngestor.js` (Get on Board multi-categoría, Remotive, We Work Remotely RSS y Working Nomads).
- [x] **T09**: Implementar `server/cv/templateRenderer.js` (plantilla HTML/CSS de 1 columna ATS-friendly fusionando `master_cv.json` + `cv_adaptation`) y `server/cv/pdfCompiler.js` (compilación a `output/cv/<empresa>_<cargo>_<YYYYMMDD>.pdf` con Playwright para `score > 75`).
- [x] **T10**: Implementar `server/pipeline/runPipeline.js` y `server/index.js` exponiendo `/api/local/health`, `/api/local/jobs`, `/api/local/pipeline/run`, `/api/local/jobs/:id/state` y `/api/local/jobs/:id/compile-cv`. Añadir proxy en `vite.config.js` y scripts `server` / `dev:full` en `package.json`.

## Fase 4: Integración en UI (`Vue 3` + `Pinia`)
- [x] **T11**: Actualizar `src/stores/jobStore.js` para sincronizar vacantes, ejecutar el pipeline local, filtrar por frescura (`< 24h`) y actualizar estados del pipeline v2 con fallback offline seguro.
- [x] **T12**: Actualizar `src/components/SearchFilters.vue` (selector de frescura `< 24h` / `< 48h` / `Todas` y pestañas de estado v2) y `src/components/JobDetailDrawer.vue` (panel de análisis Gemma: `red_flags`, `missing_keywords`, botón de descarga/compilación de CV PDF, pitch de outreach de 3 líneas y búsqueda rápida en LinkedIn).

## Fase 5: Pruebas Unitarias, Verificación y Documentación
- [x] **T13**: Implementar pruebas unitarias en `tests/unit/preFilter.spec.js`, `tests/unit/gemmaClient.spec.js` y `tests/unit/cvRenderer.spec.js` cubriendo los escenarios BDD de `spec.md` con mocks (`vi.fn()`).
- [x] **T14**: Ejecutar `.\test.cmd` y `.\build.cmd` verificando 0 errores, validar conectividad real con LM Studio (`gemma-4-e4b`) y actualizar `docs/contexto_proyecto.md` con la nueva arquitectura y Matriz Canónica.
