# Tareas: Modo Demo Público y Sanitización de Privacidad

- **Spec**: `specs/04-public-demo-mode/spec.md`
- **Plan**: `specs/04-public-demo-mode/plan.md`

## Leyenda de Estado
- `[ ]` Pendiente
- `[/]` En progreso
- `[x]` Completada

## Fase 1: Preparación, Contratos y Protección de Datos
- [x] **T01**: Crear `src/constants/runtimeMode.js` con `isLocalServerEnabled(env)` y documentar `VITE_ENABLE_LOCAL_SERVER` en `.env.example` (y habilitarlo en `.env` local).
- [x] **T02**: Agregar `data/master_cv.json` a `.gitignore`, crear `data/master_cv.example.json` anonimizado y limpiar el nombre personal en `package.json`.
- [x] **T03**: Sanitizar `src/constants/defaultConfig.js` (campos PII vacíos) y refactorizar `src/constants/profileKit.js` con `EMPTY_PROFILE_KIT` y `buildProfileKit(config)`.

## Fase 2: Implementación Core & UI Condicional
- [x] **T04**: Actualizar `src/services/coverLetterGenerator.js` para aceptar `profile` dinámico y eliminar textos personales/ubicación hardcodeados.
- [x] **T05**: Actualizar `src/stores/jobStore.js` y `src/App.vue` para respetar `isLocalServerEnabled()` (evitar peticiones a `/api/local/*` en modo público).
- [x] **T06**: Actualizar `src/components/HeaderBar.vue` (badge `"Modo Demo Público"` y subtítulo sin PII), `src/components/SearchFilters.vue` (ocultar ingesta local y bolsas ATS en modo público) y `src/components/JobDetailDrawer.vue` (ocultar panel Gemma / PDF / estado de servidor en modo público).
- [x] **T07**: Actualizar `src/components/ConfigModal.vue` (sección editable de Perfil y Contacto con placeholders) y `src/components/ApplicationAssistant.vue` (usar `buildProfileKit(store.config)` y validar campos vacíos al copiar).

## Fase 3: Pruebas Unitarias, Verificación y Documentación
- [x] **T08**: Crear `tests/unit/publicDemoMode.spec.js` con mocks de `fetch` y `localStorage` validando feature flag, cero PII, `buildProfileKit`, `generateCoverLetter`, `jobStore` y visibilidad condicional en componentes.
- [x] **T09**: Ejecutar suite completa (`.\test.cmd`) y build de producción (`.\build.cmd`), verificar ausencia de PII en `dist/` y actualizar `docs/contexto_proyecto.md`.
