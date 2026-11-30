# Especificación: Pipeline Automatizado v2 con Gemma Local y Compilador de CV Dinámico

- **ID**: `03-gemma-cv-pipeline`
- **Estado**: Completado
- **Fecha**: 2026-11-23

---

## 1. Objetivo y Resumen
Evolucionar **Job Matcher Studio** de una SPA pura con scoring por subcadenas a un **pipeline automatizado híbrido (Backend Local Node.js + Frontend Vue 3/Pinia)** que:
1. Ingiera vacantes frescas (`< 24h`) desde bolsas remotas y **ATS directos** (`Greenhouse`, `Lever`, `Ashby`) sin bloqueos CORS.
2. Filtre de forma estricta restricciones geográficas/legales ocultas en la descripción (ej. `"US Only"`, `"W2"`, `"No visa sponsorship"`).
3. Delegue a **Gemma local** (`gemma-4-e4b` vía LM Studio en `http://localhost:1234/v1`, configurable por `.env`) la normalización, scoring semántico (0–100), detección de *red flags*, extracción de *keywords* faltantes, adaptación de puntos reales de `data/master_cv.json` y redacción de un *pitch* de outreach de 3 líneas.
4. Compile automáticamente un **CV en PDF limpio y compatible con ATS** (1 columna, texto seleccionable) para toda vacante aprobada con `score > 75`.
5. Gestione la persistencia durable en disco y una máquina de estados completa en la UI (`Scraped` -> `Scored_by_Gemma` -> `CV_Adapted` -> `Applied` -> `Outreach_Sent` -> `Interview`).

---

## 2. Reglas de Negocio / Mecánicas

- **RN-01 (Infraestructura Local Gemma vía `.env`)**:
  - Toda llamada cognitiva se ejecuta contra un endpoint compatible con OpenAI (`/v1/chat/completions`) configurado mediante variables de entorno: `LLM_BASE_URL` (default `http://localhost:1234/v1`), `LLM_MODEL` (default `gemma-4-e4b`), `LLM_API_KEY` (default `lm-studio`) y `LLM_TIMEOUT_MS`.
  - Debe soportar cambio transparente entre LM Studio y Ollama (`http://localhost:11434/v1`) sin modificar código fuente.

- **RN-02 (Compuerta de Frescura `< 24h` y Pre-Filtro Determinista)**:
  - Toda vacante ingerida debe tener fecha de publicación dentro de las últimas **24 horas** (`maxAgeHours = 24`, configurable hasta `48h` en UI/query). Las vacantes más antiguas se descartan antes de invocar a Gemma para ahorrar cómputo.
  - Antes de llamar a Gemma, un pre-filtro determinista inspecciona `title`, `location`, `countries` y **`description`** para descartar ofertas presenciales fuera de Venezuela o con exclusiones explícitas (`us only`, `usa only`, `w2 only`, `citizens only`, `security clearance`, `uk only`, `eu only`, `no visa sponsorship`, `must reside in the us`).

- **RN-03 (Ingesta Multi-Fuente y ATS Directos)**:
  - Consultar APIs públicas JSON de ATS directos (`boards-api.greenhouse.io`, `api.lever.co`, `api.ashbyhq.com`) a partir de una lista curada (`data/ats_watchlist.json`).
  - Extraer enlaces ATS directos embebidos en descripciones de bolsas (`Get on Board`, `Remotive`, `We Work Remotely`, `Working Nomads`) cuando existan.
  - Ampliar `Get on Board` a categorías web/frontend/backend además de `programming`.

- **RN-04 (Sanitización HTML y Salida Estructurada de Gemma)**:
  - Las descripciones HTML se limpian a texto plano estructurado (preservando encabezados y viñetas, eliminando etiquetas/estilos) y se acotan antes de enviarse a Gemma.
  - Gemma debe responder exclusivamente en JSON estricto validado con esquema: `score` (0–100), `language` (`es`|`en`), `remote_verdict` (`LATAM_ELIGIBLE`|`GLOBAL`|`RESTRICTED`), `red_flags[]`, `matched_keywords[]`, `missing_keywords[]`, `cv_adaptation` (`target_title`, `custom_summary`, `prioritized_skills[]`, `experience_bullet_overrides[]`) y `outreach_pitch_3_lines`.

- **RN-05 (Cero Alucinaciones en el CV Maestro)**:
  - El archivo `data/master_cv.json` contiene exclusivamente experiencia, tecnologías y logros reales verificados de Frederick Gonzalez (Orixzone, Turpial Development, Jirehpro, Alphas.Technology, Doover Network, Oruga Studio; UNEXCA Ingeniería en Informática; Inglés `B1`).
  - El prompt de sistema prohíbe a Gemma inventar empresas, cargos, años de experiencia o tecnologías no presentes en `master_cv.json`. Solo puede reordenar, priorizar y adaptar el enfoque de los bullets existentes.

- **RN-06 (Compilación Automática de CV PDF ATS-Friendly)**:
  - Para cada vacante con `score > 75` y `remote_verdict !== "RESTRICTED"`, el sistema compila un PDF de **1 sola columna** (HTML/CSS `@page` -> PDF vía Playwright/Puppeteer) en `output/cv/<empresa>_<cargo>_<YYYYMMDD>.pdf`.
  - Si `score <= 75`, la vacante se guarda como `Scored_by_Gemma` pero no se compila PDF automáticamente (puede solicitarse manualmente desde la UI).

- **RN-07 (Deduplicación y Máquina de Estados)**:
  - Deduplicación por `canonicalUrl` (sin parámetros `utm_*`) y clave normalizada `company_slug + title_slug`.
  - Estados trazables en `data/jobs_db.json`: `Scraped` -> `Scored_by_Gemma` -> `CV_Adapted` -> `Applied` -> `Outreach_Sent` -> `Interview` (más `Discarded` con `discard_reason`).
  - El seguimiento de notas personales y cambios de estado desde la UI en Vue 3 se persiste en disco vía API local.

---

## 3. Escenarios y Criterios de Aceptación (Gherkin / BDD)

### Escenario 1: Ingesta y Compuerta `< 24h` + Red Flags
- **Dado** que el pipeline consulta Greenhouse, Remotive y Get on Board
- **Cuando** llegan vacantes publicadas hace 48 horas o con `"US work authorization required (W2 only)"` en el cuerpo HTML de la descripción
- **Entonces** el pre-filtro las descarta inmediatamente sin consumir tokens de Gemma y registra el conteo de descartes por frescura/geografía.

### Escenario 2: Evaluación y Estructuración con Gemma Local
- **Dado** una vacante remota publicada hace 6 horas para `"Senior Angular & Python Engineer"`
- **Cuando** el sanitizador limpia el HTML y envía el payload a `http://localhost:1234/v1/chat/completions` con el modelo `gemma-4-e4b`
- **Entonces** Gemma devuelve un JSON válido con `score > 75`, `remote_verdict: "LATAM_ELIGIBLE"`, keywords faltantes, bullets reordenados basados solo en `master_cv.json` y un `outreach_pitch_3_lines`, pasando la vacante al estado `Scored_by_Gemma`.

### Escenario 3: Compilación Automática de CV PDF
- **Dado** una vacante evaluada por Gemma con `score: 84` y `remote_verdict: "LATAM_ELIGIBLE"`
- **Cuando** finaliza el scoring
- **Entonces** el compilador fusiona `data/master_cv.json` con `cv_adaptation`, genera un PDF de 1 columna seleccionable en `output/cv/` y actualiza el estado de la vacante a `CV_Adapted`.

### Escenario 4: Revisión, Postulación y Outreach desde la UI
- **Dado** una vacante en estado `CV_Adapted` abierta en el `JobDetailDrawer`
- **Cuando** el usuario revisa los *red flags*, descarga el PDF generado, copia el *pitch* de 3 líneas y marca la vacante como postulada
- **Entonces** la UI actualiza el estado a `Applied` (y posteriormente `Outreach_Sent` / `Interview`), persistiendo el cambio en `data/jobs_db.json`.

---

## 4. Casos Borde y Manejo de Errores
- **LM Studio / Ollama apagado o timeout**: Si el endpoint local no responde en `LLM_TIMEOUT_MS`, la vacante permanece en estado `Scraped` con `llm_error` registrado para reintento posterior, sin bloquear la ingesta ni perder la vacante.
- **JSON malformado devuelto por Gemma**: Se aplica extracción segura de bloque JSON + validación de esquema; si falla tras 1 reintento, se degrada a estado `Scraped` con error de parseo y fallback al scoring determinista básico.
- **Fallo de compilación PDF**: Si Playwright/Puppeteer falla al renderizar, la vacante queda en `Scored_by_Gemma` con `pdf_error` visible y botón de reintento manual.
- **Tasa límite / error de red en un ATS o bolsa**: `Promise.allSettled` aísla el fallo a esa fuente sin detener las demás.

---

## 5. Fuera de Alcance (Out of Scope)
- Envío automático de formularios en portales externos (auto-click / auto-submit en Greenhouse/Lever/LinkedIn) o bypass de CAPTCHAs.
- Envío automático de mensajes por LinkedIn o correo electrónico (el sistema genera y deja listo el pitch de 3 líneas para copiar/enviar manualmente).
- Base de datos remota en la nube o autenticación multi-usuario (el sistema es estrictamente local).
