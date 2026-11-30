# Plan Técnico: Generación de CV Bilingüe (Español e Inglés)

- **Spec Asociada**: `specs/05-bilingual-cv-pdf/spec.md`
- **Fecha**: 2026-11-30

## 1. Arquitectura y Diseño de Solución

### A. Contrato LLM Bilingüe (`gemmaClient.js` + `schemaValidator.js`)
- En `server/llm/gemmaClient.js`:
  - Se actualiza `SYSTEM_PROMPT` para solicitar `cv_adaptation_es` (contenido adaptado en español) y `cv_adaptation_en` (contenido adaptado en inglés), manteniendo las reglas estrictas de no alucinación.
- En `server/llm/schemaValidator.js`:
  - Se extrae un helper puro `normalizeCvAdaptation(adapt)` para evitar duplicar la validación de `target_title`, `custom_summary`, `prioritized_skills` y `experience_bullet_overrides`.
  - `validateGemmaAnalysis(parsed)` normaliza `cv_adaptation_es`, `cv_adaptation_en` y mantiene `cv_adaptation` apuntando al idioma principal (`parsed.language === 'es' ? cv_adaptation_es : cv_adaptation_en`) para retrocompatibilidad.
  - Si un JSON legacy trae solo `cv_adaptation`, se usa como fallback para ambos (`cv_adaptation_es` y `cv_adaptation_en`).

### B. Compilación Dual en `server/cv/pdfCompiler.js`
- `compileCvPdf(masterCv, job, outputDir)`:
  - Genera el prefijo base `${toSafeSlug(job.company)}_${toSafeSlug(job.title)}_${dateTag}`.
  - Selecciona `adaptationEs = analysis.cv_adaptation_es || analysis.cv_adaptation || {}` y `adaptationEn = analysis.cv_adaptation_en || analysis.cv_adaptation || {}`.
  - Renderiza ambos HTML con `renderAtsCvHtml(masterCv, adaptationEs, 'es')` y `renderAtsCvHtml(masterCv, adaptationEn, 'en')`.
  - Lanza una sola instancia de Chromium (`chromium.launch`) y compila ambos PDFs (`_es.pdf` y `_en.pdf`) secuencialmente en páginas limpias antes de cerrar el navegador.
  - Retorna:
    ```js
    {
      es: { fileName: '..._es.pdf', absPath: '...', publicUrl: '/output/cv/..._es.pdf' },
      en: { fileName: '..._en.pdf', absPath: '...', publicUrl: '/output/cv/..._en.pdf' },
      publicUrl: primaryLang === 'es' ? es.publicUrl : en.publicUrl
    }
    ```

### C. Persistencia y Endpoints (`server/pipeline/runPipeline.js` y `server/index.js`)
- Tanto `evaluateSingleJobWithGemma` como `POST /api/local/jobs/:id/compile-cv` guardan:
  - `cvPdfPaths: { es: compiled.es.publicUrl, en: compiled.en.publicUrl }`
  - `cvPdfPath: compiled.publicUrl` (retrocompatibilidad)

### D. UI en `src/components/JobDetailDrawer.vue`
- Cuando `store.selectedJob.cvPdfPaths?.es || store.selectedJob.cvPdfPaths?.en` exista:
  - Renderiza `📄 CV Español (PDF)` (si `cvPdfPaths.es`) y `📄 CV English (PDF)` (si `cvPdfPaths.en`).
- Si solo existe el campo legacy `store.selectedJob.cvPdfPath` (sin `cvPdfPaths`), muestra `📄 Descargar CV PDF Adaptado`.
- El botón `"⚙️ Compilar CV PDF"` se muestra si no existen `cvPdfPaths` ni `cvPdfPath` (o junto a un botón `"🔄 Recompilar PDFs (ES/EN)"` si se desea regenerar).

## 2. Archivos a Crear / Modificar
| Archivo | Acción | Responsabilidad |
| :--- | :--- | :--- |
| `server/llm/gemmaClient.js` | Modificar | Solicitar `cv_adaptation_es` y `cv_adaptation_en` en `SYSTEM_PROMPT` |
| `server/llm/schemaValidator.js` | Modificar | Validar `cv_adaptation_es` y `cv_adaptation_en` con fallback legacy |
| `server/cv/pdfCompiler.js` | Modificar | Compilar ambos PDFs (`_es.pdf` y `_en.pdf`) en una sesión Playwright |
| `server/pipeline/runPipeline.js` | Modificar | Persistir `cvPdfPaths: { es, en }` y `cvPdfPath` |
| `server/index.js` | Modificar | Persistir `cvPdfPaths: { es, en }` en `/api/local/jobs/:id/compile-cv` |
| `src/components/JobDetailDrawer.vue` | Modificar | Mostrar ambos botones `📄 CV Español (PDF)` y `📄 CV English (PDF)` |
| `tests/unit/bilingualCv.spec.js` | Crear | Pruebas unitarias de `schemaValidator`, `pdfCompiler` (mock Playwright/fs) y `JobDetailDrawer` |

## 3. Estrategia de Pruebas y Mocks (Obligatorio)
- **Mocks / Fakes requeridos**:
  - Mock de `playwright` (`chromium.launch` -> `newPage` -> `setContent` / `pdf` / `close`) para validar que `compileCvPdf` genera ambos archivos `_es.pdf` y `_en.pdf` con una sola sesión de navegador.
- **Casos de prueba unitarios** (`tests/unit/bilingualCv.spec.js` + suite existente):
  1. `validateGemmaAnalysis` valida y normaliza `cv_adaptation_es` y `cv_adaptation_en`.
  2. `validateGemmaAnalysis` hace fallback seguro cuando el JSON legacy solo trae `cv_adaptation`.
  3. `compileCvPdf` invoca `page.pdf` dos veces con rutas terminadas en `_es.pdf` y `_en.pdf` y retorna `{ es, en, publicUrl }`.
  4. `JobDetailDrawer` muestra ambos botones `📄 CV Español (PDF)` y `📄 CV English (PDF)` cuando `cvPdfPaths` está presente.
