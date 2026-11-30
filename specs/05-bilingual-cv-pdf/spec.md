# Especificación: Generación de CV Bilingüe (Español e Inglés)

- **ID**: `05-bilingual-cv-pdf`
- **Estado**: Borrador
- **Fecha**: 2026-11-30

## 1. Objetivo y Resumen
Ampliar el flujo de evaluación IA y compilación de CV PDF para que, por cada vacante evaluada o compilada, se generen **dos archivos PDF ATS-friendly**: uno completamente en **Español (`_es.pdf`)** y otro en **Inglés (`_en.pdf`)**, con sus respectivos botones de descarga en [JobDetailDrawer.vue](file:///e:/www/Deeply/Jobs_Studio/src/components/JobDetailDrawer.vue).

## 2. Reglas de Negocio / Mecánicas
- **RN-01 (Adaptación Bilingüe por LLM)**:
  - El prompt del sistema en `server/llm/gemmaClient.js` y el validador en `server/llm/schemaValidator.js` deben solicitar y validar `cv_adaptation_es` y `cv_adaptation_en` (manteniendo compatibilidad retroactiva si un registro previo solo tiene `cv_adaptation`).
  - Cada variante (`es` y `en`) incluye `target_title`, `custom_summary`, `prioritized_skills` y `experience_bullet_overrides` traducidos al idioma correspondiente sin alucinar empresas, cargos ni fechas de `master_cv.json`.
- **RN-02 (Compilación Dual en `output/cv/`)**:
  - `compileCvPdf(masterCv, job, outputDir)` compila dos PDFs en una sola sesión de navegador Playwright:
    - `<empresa>_<cargo>_<fecha>_es.pdf` (usando `cv_adaptation_es` + encabezados en español)
    - `<empresa>_<cargo>_<fecha>_en.pdf` (usando `cv_adaptation_en` + encabezados en inglés)
- **RN-03 (Persistencia de Rutas en `jobs_db.json`)**:
  - El objeto de vacante guarda `cvPdfPaths: { es: '/output/cv/..._es.pdf', en: '/output/cv/..._en.pdf' }` (y mantiene `cvPdfPath` apuntando al idioma principal de la vacante para compatibilidad retroactiva).
- **RN-04 (Descarga Dual en UI)**:
  - En [JobDetailDrawer.vue](file:///e:/www/Deeply/Jobs_Studio/src/components/JobDetailDrawer.vue), cuando existan PDFs generados, se muestran ambos botones de descarga:
    - `📄 CV Español (PDF)`
    - `📄 CV English (PDF)`

## 3. Escenarios y Criterios de Aceptación (Gherkin / BDD)

### Escenario 1: Evaluación con IA devuelve adaptación bilingüe
- **Dado** una vacante evaluada por el LLM (`evaluateJob`)
- **Cuando** el JSON es validado por `validateGemmaAnalysis`
- **Entonces** contiene `cv_adaptation_es` (en español) y `cv_adaptation_en` (en inglés), además de `cv_adaptation` por compatibilidad.

### Escenario 2: Compilación genera 2 PDFs con sufijos `_es.pdf` y `_en.pdf`
- **Dado** una vacante con análisis bilingüe (o sin análisis previo, usando fallback de `master_cv`)
- **Cuando** se ejecuta `compileCvPdf` (ya sea automático tras evaluación o manual vía `POST /api/local/jobs/:id/compile-cv`)
- **Entonces** se crean ambos archivos `<slug_empresa>_<slug_cargo>_<YYYYMMDD>_es.pdf` y `_en.pdf` en `output/cv/`
- **Y** se devuelve `cvPdfPaths: { es, en }`.

### Escenario 3: Visualización en `JobDetailDrawer.vue`
- **Dado** una vacante con `cvPdfPaths.es` y `cvPdfPaths.en` en modo local
- **Cuando** el usuario abre el drawer de la vacante
- **Entonces** ve ambos botones `📄 CV Español (PDF)` y `📄 CV English (PDF)` apuntando a sus respectivas URLs.

## 4. Casos Borde y Manejo de Errores
- **Vacantes antiguas en `jobs_db.json`**: Si una vacante guardada previamente solo tiene `cvPdfPath` (sin `cvPdfPaths`), la UI sigue mostrando el enlace único disponible sin romper.
- **LLM devuelve solo `cv_adaptation` (formato legacy)**: `schemaValidator.js` hace fallback seguro asignando `cv_adaptation` a ambos idiomas (`cv_adaptation_es` / `cv_adaptation_en`) para que nunca falle la compilación dual.

## 5. Fuera de Alcance (Out of Scope)
- Traducción automática offline de `master_cv.json` sin LLM cuando no hay análisis previo (en compilación sin análisis previo se usan encabezados del idioma destino + datos de `master_cv.json`).
