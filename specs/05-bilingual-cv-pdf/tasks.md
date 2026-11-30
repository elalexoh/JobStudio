# Tareas: Generación de CV Bilingüe (Español e Inglés)

- **Spec**: `specs/05-bilingual-cv-pdf/spec.md`
- **Plan**: `specs/05-bilingual-cv-pdf/plan.md`

## Leyenda de Estado
- `[ ]` Pendiente
- `[/]` En progreso
- `[x]` Completada

## Fase 1: Contrato LLM y Validación Bilingüe
- [x] **T01**: Actualizar `SYSTEM_PROMPT` en `server/llm/gemmaClient.js` para solicitar `cv_adaptation_es` y `cv_adaptation_en`.
- [x] **T02**: Refactorizar `server/llm/schemaValidator.js` con `normalizeCvAdaptation()` para validar `cv_adaptation_es` y `cv_adaptation_en` con fallback legacy.

## Fase 2: Compilación Dual PDF, Persistencia y UI
- [x] **T03**: Actualizar `server/cv/pdfCompiler.js` para generar ambos PDFs (`_es.pdf` y `_en.pdf`) en una sesión Playwright y retornar `{ es, en, publicUrl }`.
- [x] **T04**: Actualizar `server/pipeline/runPipeline.js` y `server/index.js` para guardar `cvPdfPaths: { es, en }` y `cvPdfPath`.
- [x] **T05**: Actualizar `src/components/JobDetailDrawer.vue` para mostrar `📄 CV Español (PDF)` y `📄 CV English (PDF)`.

## Fase 3: Pruebas Unitarias, Verificación y Documentación
- [x] **T06**: Crear `tests/unit/bilingualCv.spec.js` cubriendo `schemaValidator`, `pdfCompiler` (con mock de Playwright) y `JobDetailDrawer`.
- [x] **T07**: Ejecutar `.\test.cmd`, `.\build.cmd` y actualizar `docs/contexto_proyecto.md`.
