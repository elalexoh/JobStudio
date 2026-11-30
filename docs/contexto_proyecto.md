# Contexto del Proyecto: Job Matcher Studio

## 1. Visión y Lógica de Negocio / Dominio
Job Matcher Studio es una aplicación local para **Frederick Gonzalez (Desarrollador Web Full Stack)** orientada a la búsqueda activa, evaluación semántica y seguimiento de postulaciones de empleo remoto y compatible con su perfil técnico y ubicación (Caracas / Venezuela / Remoto Global / LATAM).

### Reglas de Negocio Principales
- **Agregación Multi-Fuente**: Conexión a bolsas de empleo públicas directas (Get on Board, Remotive, Arbeitnow). RemoteOK configurable/desactivado por defecto.
- **Filtro Geográfico Estricto**:
  - Empleos en Venezuela: Se admiten remotos o presenciales (si `allowPresencialVenezuela: true`).
  - Empleos en el Exterior: Exclusivamente remotos (`fully_remote` o `remote_local` con `countries: ["Remote"]`). Vacantes híbridas o presenciales en Santiago, Bogotá, Lima, etc. son descartadas automáticamente para evitar rechazos de postulación por residencia.
  - Exclusión de ofertas que exijan residencia física única ("Chile Only", "US Only", etc.).
- **Algoritmo de Afinidad (Scoring)**:
  - Tecnologías primarias (+30 título, +15 descripción): `Python`, `Flask`, `Django`, `Angular`, `Vue`, `Nuxt`, `Laravel`, `PHP`, `TypeScript`, `JavaScript`.
  - Habilidades secundarias (+10 título, +5 descripción): `Fullstack`, `Frontend`, `Backend`, `REST API`, `SCSS/Sass`, `Git`.
  - Bonus geográfico (+25 puntos): Menciona `Caracas` o `Venezuela`.
  - Normalización en porcentaje de afinidad (base 60 pts = 100%).
- **Gestión de Estados de Postulación**: Ciclo de vida de la vacante (`Nueva`, `Guardada / Favorita`, `Postulada`, `Descartada`) con soporte para bitácora/notas personales persistentes.
- **Interoperabilidad**: Compatibilidad con el flujo de automatización en n8n (`job_matcher_workflow.json`).

---

## 2. Stack Tecnológico y Dependencias
- **Runtime / Entorno**: Node.js (instalado en el sistema).
- **Herramienta de Construcción / Bundler**: Vite (`@vitejs/plugin-vue`).
- **Framework Frontend**: Vue 3 con Single File Components (`.vue`) usando `<script setup>` y Composition API.
- **Gestión de Estado**: Pinia Store centralizado (`pinia`).
- **Motor de Estilos**: SCSS modular (`sass` / `sass-embedded`) sin dependencias de frameworks CSS utilitarios (Tailwind/Bootstrap).
- **Persistencia Local**: `localStorage` del navegador para notas y estados de postulación.

---

## 3. Arquitectura y Estructura de Carpetas
```text
Jobs_Studio/
├── docs/
│   └── contexto_proyecto.md       # Base de conocimiento viva del proyecto
├── specs/
│   └── 01-local-job-search/       # Especificación de la primera funcionalidad
│       ├── spec.md                # Requisitos funcionales y BDD
│       ├── plan.md                # Plan técnico y arquitectura
│       └── tasks.md               # Tareas secuenciales atómicas
├── src/
│   ├── assets/
│   │   └── styles/                # Arquitectura modular SCSS
│   │       ├── _variables.scss
│   │       ├── _mixins.scss
│   │       ├── _base.scss
│   │       └── main.scss
│   ├── components/                # Componentes SFC (.vue)
│   │   ├── HeaderBar.vue
│   │   ├── StatsDashboard.vue
│   │   ├── SearchFilters.vue
│   │   ├── JobCard.vue
│   │   └── JobDetailDrawer.vue
│   ├── stores/                    # Pinia Stores
│   │   └── jobStore.js
│   ├── services/                  # Adaptadores de API y normalización
│   │   ├── remoteOkAdapter.js
│   │   ├── arbeitnowAdapter.js
│   │   └── jobMatcherEngine.js
│   ├── types/                     # Definiciones de modelos y contratos
│   ├── App.vue                    # Componente raíz
│   └── main.js                    # Entry point Vite + Pinia
├── tests/                         # Pruebas unitarias y fixtures
│   ├── fixtures/                  # Payloads simulados de RemoteOK y Arbeitnow
│   ├── matcher.spec.js            # Pruebas del motor de scoring
│   └── components/                # Pruebas de componentes con @vue/test-utils
├── package.json
├── vite.config.js
├── vitest.config.js
├── job_matcher_workflow.json      # Pipeline n8n original
└── README.md
```

---

## 4. Estrategia de Testing y Mocks
- **Framework de Pruebas**: Vitest.
- **Testing de Componentes**: `@vue/test-utils` con entorno `jsdom` o `happy-dom`.
- **Estrategia de Mocks & Fakes**:
  - Fixtures estáticos JSON para respuestas de RemoteOK y Arbeitnow en `tests/fixtures/`.
  - Mocks de red mediante `vi.fn()` / `fetchMock` para pruebas unitarias sin dependencias externas.
  - Mock de `localStorage` para verificar la persistencia del Pinia Store.

---

## 5. Historial de Especificaciones (`specs/`)
- `01-local-job-search`: Motor de búsqueda local, algoritmo de afinidad, selector de idioma (3 modos), reglas geográficas VE/exterior, panel de configuración interactivo, componentes Vue 3 (SFC .vue) con SCSS modular, Pinia y seguimiento de postulaciones con Vitest. Integración multi-fuente: Get on Board, Remotive, RemoteOK y Arbeitnow. [Completado e Implementado]
- `02-auto-apply-assistant`: Asistente de postulación inteligente con generador dinámico de cartas de presentación / pitch adaptados a cada vacante (ES/EN) y kit de copiado 1-Click de datos de contacto. [Completado e Implementado]
- `03-gemma-cv-pipeline`: Pipeline automatizado v2 con servidor local Node.js (`server/`), ingesta de ATS directos (Greenhouse, Lever, Ashby) y bolsas, compuerta `< 24h` + red flags en descripción, evaluación JSON estructurada con Gemma local (`gemma-4-e4b` vía LM Studio/Ollama), compilador de CV PDF ATS-friendly (`data/master_cv.json` -> Playwright) y máquina de estados en UI Vue 3/Pinia. [Completado e Implementado]
- `04-public-demo-mode`: Adaptación para despliegue público estático (Netlify) con feature flag `VITE_ENABLE_LOCAL_SERVER`, ocultamiento limpio de controles locales (Gemma/ATS/PDF), badge `"Modo Demo Público"`, eliminación de PII en código cliente, perfil editable con placeholders en `localStorage`, y protección de `data/master_cv.json` en `.gitignore` con plantilla `data/master_cv.example.json`. [Completado e Implementado]
- `05-bilingual-cv-pdf`: Generación dual de CVs PDF ATS-friendly en Español (`_es.pdf`) e Inglés (`_en.pdf`) con `cv_adaptation_es` y `cv_adaptation_en` desde el LLM, compilación en una sesión Playwright y descarga dual en `JobDetailDrawer.vue`. [Completado e Implementado]

---

## 6. Matriz Canónica de Navegación Rápida (Zero-Search Architecture)

| Subsistema | Core / Lógica | Adaptadores / Vistas / Endpoints | Tests / Fixtures |
| :--- | :--- | :--- | :--- |
| **Configuración & Datos Base** | `server/config/env.js`, `src/constants/runtimeMode.js`, `src/constants/defaultConfig.js`, `src/constants/profileKit.js` | `data/master_cv.example.json`, `data/ats_watchlist.json`, `.env.example`, `src/components/ConfigModal.vue` | `tests/fixtures/gemma_responses.json`, `tests/unit/publicDemoMode.spec.js` |
| **Pre-Filtro `< 24h` & Red Flags** | `server/filters/preFilter.js`, `src/services/scoringEngine.js` | `server/pipeline/runPipeline.js` | `tests/unit/preFilter.spec.js`, `tests/unit/scoringEngine.spec.js` |
| **Ingesta ATS & Bolsas** | `server/ingestors/atsIngestor.js`, `server/ingestors/boardsIngestor.js` | `src/services/getOnBrdAdapter.js`, `remotiveAdapter.js`, `arbeitnowAdapter.js`, `remoteOkAdapter.js` | `tests/fixtures/greenhouse.json`, `lever.json`, `ashby.json`, `wwr.xml` |
| **Cliente Gemma Local** | `server/llm/htmlSanitizer.js`, `server/llm/schemaValidator.js`, `server/llm/gemmaClient.js` | `server/index.js` (`/api/local/pipeline/run`, `/api/local/health`) | `tests/unit/gemmaClient.spec.js` |
| **Compilador de CV PDF** | `server/cv/templateRenderer.js`, `server/cv/pdfCompiler.js` | `server/index.js` (`/api/local/jobs/:id/compile-cv`, `/output/cv/`) | `tests/unit/cvRenderer.spec.js`, `tests/unit/bilingualCv.spec.js` |
| **Persistencia & UI Vue 3** | `server/db/jobRepository.js`, `src/stores/jobStore.js` | `src/components/SearchFilters.vue`, `JobDetailDrawer.vue`, `JobCard.vue`, `ApplicationAssistant.vue` | `tests/unit/jobStore.spec.js`, `tests/components/JobCard.spec.js` |
