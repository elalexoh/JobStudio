# Tareas de Implementación: Búsqueda Local, Scoring Semántico y Gestión de Postulaciones

- **ID**: `01-local-job-search`
- **Estado**: Completado
- **Fecha**: 2026-11-12
- **Autor**: Frederick Gonzalez

---

## Lista de Tareas Secuenciales

### Fase 1: Configuración Base y Toolchain
- [x] **T-01**: Crear `package.json` con dependencias (Vue 3, Pinia, Sass, Vite, Vitest, @vue/test-utils, happy-dom).
- [x] **T-02**: Configurar `vite.config.js` y `vitest.config.js` con soporte para Vue SFC y resolución de alias.
- [x] **T-03**: Crear `index.html` y punto de entrada `src/main.js` montando la app con Pinia.

### Fase 2: Servicios Nucleares y Suite de Pruebas
- [x] **T-04**: Crear fixtures de prueba en `tests/fixtures/` (`getonbrd.json`, `remoteok.json`, `arbeitnow.json`) y valores base en `src/constants/defaultConfig.js`.
- [x] **T-05**: Implementar `src/services/languageDetector.js` (heurística de idioma ES/EN) y suite de pruebas `tests/unit/languageDetector.spec.js`.
- [x] **T-06**: Implementar `src/services/scoringEngine.js` (pesos de skills, bonus VE, filtro exterior remoto) y suite de pruebas `tests/unit/scoringEngine.spec.js`.
- [x] **T-07**: Implementar adaptadores de APIs (`getOnBrdAdapter.js`, `remoteOkAdapter.js`, `arbeitnowAdapter.js`, `corsProxy.js` y `defaultDataset.js`).

### Fase 3: Estado Centralizado (Pinia) y Persistencia
- [x] **T-08**: Implementar `src/stores/jobStore.js` con selector de idioma en 3 modos (`todos_priorizar_es`, `solo_es`, `solo_en`), ordenamiento prioritario español, gestión de estados y persistencia en `localStorage`.
- [x] **T-09**: Crear suite de pruebas de store `tests/unit/jobStore.spec.js`.

### Fase 4: Estilos SCSS Modulares
- [x] **T-10**: Crear arquitectura SCSS en `src/assets/styles/`:
  - `_variables.scss` (Design tokens, paleta, sombras, radios)
  - `_mixins.scss` (Flexbox/grid, media queries, botones, tarjetas)
  - `_base.scss` (Resets, tipografía, containers)
  - `main.scss` (Importador central)

### Fase 5: Componentes Vue SFC (.vue)
- [x] **T-11**: Crear `src/components/HeaderBar.vue` (Título, estado de sincronización, botón de Configuración).
- [x] **T-12**: Crear `src/components/StatsDashboard.vue` (Contadores: Totales, Alta Afinidad, Guardadas, Postuladas).
- [x] **T-13**: Crear `src/components/SearchFilters.vue` (Búsqueda reactiva, selector de modo de idioma, tabs de estado).
- [x] **T-14**: Crear `src/components/JobCard.vue` (Badges de idioma [ES]/[EN], score, tags, botones de acción) y prueba `tests/components/JobCard.spec.js`.
- [x] **T-15**: Crear `src/components/JobDetailDrawer.vue` (Descripción completa formateada y bitácora de notas personales).
- [x] **T-16**: Crear `src/components/ConfigModal.vue` (Editor de habilidades primarias/secundarias, exclusiones, toggle presencial VE y umbral).
- [x] **T-17**: Crear `src/components/ToastNotify.vue` (Notificaciones emergentes de feedback).
- [x] **T-18**: Integrar todo en `src/App.vue`.

### Fase 6: Verificación y Entrega
- [x] **T-19**: Scripts Clean CLI (`dev.cmd`, `test.cmd`, `build.cmd`) listos para ejecución directa.
- [x] **T-20**: Actualizar `README.md` con instrucciones de ejecución (`.\dev.cmd`, `.\test.cmd`, `.\build.cmd`).
