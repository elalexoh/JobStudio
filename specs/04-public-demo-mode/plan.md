# Plan Técnico: Modo Demo Público y Sanitización de Privacidad

- **Spec Asociada**: `specs/04-public-demo-mode/spec.md`
- **Fecha**: 2026-11-30

## 1. Arquitectura y Diseño de Solución

### A. Feature Flag de Entorno (`isLocalMode`)
- Se crea un helper centralizado `src/constants/runtimeMode.js` que expone:
  - `isLocalServerEnabled()`: lee `import.meta.env.VITE_ENABLE_LOCAL_SERVER === 'true'`.
- En `src/stores/jobStore.js`:
  - Se agrega `localServerEnabled: isLocalServerEnabled()` al estado o getter.
  - `syncFromLocalServer()` retorna `false` de inmediato sin hacer `fetch('/api/local/jobs')` si `!isLocalServerEnabled()`.
  - `App.vue` solo intenta `syncFromLocalServer()` cuando `isLocalServerEnabled()` es `true`; en modo público carga directamente `store.loadJobs()`.
- En `.env.example` se documenta `VITE_ENABLE_LOCAL_SERVER=false` (y en `.env` local se mantiene `VITE_ENABLE_LOCAL_SERVER=true` para el desarrollador).

### B. Ocultamiento Limpio en UI
- **`HeaderBar.vue`**:
  - Muestra el badge discreto `"Modo Demo Público"` cuando `!store.isLocalModeActive` (es decir, `!store.localServerEnabled`).
  - Solo muestra `candidateName` / `candidateRole` si el usuario los configuró en su perfil (`store.config.candidateName`), de lo contrario muestra un subtítulo genérico: `"Búsqueda activa y scoring inteligente"`.
- **`SearchFilters.vue`**:
  - El botón `"🔄 Ingestar Ofertas (< 24h)"` y las opciones exclusivas del scraper local en el `<select>` de bolsas (`Greenhouse (ATS)`, `Lever (ATS)`, `Ashby (ATS)`) se renderizan condicionalmente con `v-if="store.localServerEnabled && store.localServerOnline"` (o `store.localServerEnabled`).
- **`JobDetailDrawer.vue`**:
  - El panel completo de `"🤖 Análisis Gemma"` (incluyendo el `<select>` de estado de servidor, veredicto remoto, red flags, botón `"Evaluar y Adaptar con Gemma"` y botones de `"Compilar CV PDF"` / `"Descargar CV PDF"`) se muestra únicamente cuando `store.localServerEnabled && (store.localServerOnline || store.selectedJob.gemmaAnalysis)`.

### C. Sanitización de PII y Perfil Editable en `localStorage`
- **`src/constants/defaultConfig.js`**:
  - `candidateName: ''`, `candidateRole: ''`, `email: ''`, `candidateCountry: ''`, `location: ''`, `portfolioUrl: ''`, `githubUrl: ''`, `linkedinUrl: ''`.
- **`src/constants/profileKit.js`**:
  - Se elimina todo dato personal real. Se exporta `EMPTY_PROFILE_KIT` con campos vacíos y un helper `buildProfileKit(config)` que construye dinámicamente el objeto de perfil y `formattedBlock` a partir de `store.config` (solo incluyendo los campos que el usuario haya llenado).
- **`ConfigModal.vue`**:
  - Se agrega una sección **"👤 Tu Perfil y Datos de Contacto (Opcional)"** al inicio del modal con inputs vacíos y `placeholder` claros (Nombre, Rol, Email, Ubicación, Portafolio, GitHub, LinkedIn) vinculados a `formConfig` y persistidos en `localStorage`.
- **`ApplicationAssistant.vue` y `coverLetterGenerator.js`**:
  - `ApplicationAssistant.vue` lee el perfil reactivo desde `buildProfileKit(store.config)` y valida antes de copiar: si el campo o el bloque completo está vacío, muestra un toast invitando a completar el perfil en `⚙️ Filtros & Pesos` (o muestra un acceso directo).
  - `generateCoverLetter(job, format, overrideCompany, profile)` recibe `profile` como parámetro opcional (sin importar PII hardcodeada ni mencionar `"Caracas, Venezuela"` salvo que venga en `profile.location`).

### D. Protección de Archivos Privados en Git y Limpieza
- **`.gitignore`**: Agregar `data/master_cv.json`.
- **`data/master_cv.example.json`**: Crear plantilla anonimizada con la misma estructura JSON que `master_cv.json`.
- **`package.json`**: Actualizar `"description"` removiendo el nombre personal.

## 2. Archivos a Crear / Modificar
| Archivo | Acción | Responsabilidad |
| :--- | :--- | :--- |
| `src/constants/runtimeMode.js` | Crear | Helper `isLocalServerEnabled()` basado en `VITE_ENABLE_LOCAL_SERVER` |
| `data/master_cv.example.json` | Crear | Plantilla anonimizada de CV maestro para el repositorio |
| `tests/unit/publicDemoMode.spec.js` | Crear | Pruebas unitarias de feature flag, `buildProfileKit`, `generateCoverLetter` sin PII y `jobStore` en modo público |
| `.gitignore` | Modificar | Ignorar `data/master_cv.json` |
| `.env.example` | Modificar | Documentar `VITE_ENABLE_LOCAL_SERVER` |
| `package.json` | Modificar | Eliminar nombre personal en `description` |
| `src/constants/defaultConfig.js` | Modificar | Vaciar campos PII por defecto |
| `src/constants/profileKit.js` | Modificar | Reemplazar PII por `EMPTY_PROFILE_KIT` y `buildProfileKit(config)` |
| `src/services/coverLetterGenerator.js` | Modificar | Aceptar `profile` dinámico y eliminar ubicación/nombre hardcodeados |
| `src/stores/jobStore.js` | Modificar | Respetar `isLocalServerEnabled()` en `syncFromLocalServer()` y exponer `localServerEnabled` |
| `src/App.vue` | Modificar | Evitar llamada a `syncFromLocalServer()` en modo público |
| `src/components/HeaderBar.vue` | Modificar | Mostrar badge `"Modo Demo Público"` y subtítulo sin PII |
| `src/components/SearchFilters.vue` | Modificar | Ocultar botón de ingesta local y filtros ATS en modo público |
| `src/components/JobDetailDrawer.vue` | Modificar | Ocultar panel Gemma / PDF / estado servidor en modo público |
| `src/components/ConfigModal.vue` | Modificar | Agregar sección editable de Perfil / Contacto con placeholders |
| `src/components/ApplicationAssistant.vue` | Modificar | Usar `buildProfileKit(store.config)` y validar campos vacíos al copiar |

## 3. Contratos, Modelos e Interfaces
```js
// src/constants/runtimeMode.js
export function isLocalServerEnabled(env = import.meta.env) {
  return String(env?.VITE_ENABLE_LOCAL_SERVER || '').toLowerCase() === 'true';
}

// src/constants/profileKit.js
export function buildProfileKit(config = {}) {
  // Retorna { fullName, role, email, location, portfolioUrl, githubUrl, linkedinUrl, formattedBlock, hasAnyField }
}

// src/services/coverLetterGenerator.js
export function generateCoverLetter(job, format = 'getonbrd', overrideCompany = null, profile = {})
```

## 4. Estrategia de Pruebas y Mocks (Obligatorio)
- **Mocks / Fakes requeridos**:
  - Mock de `fetch` global (`vi.fn()`) para verificar que `syncFromLocalServer()` **no** realiza peticiones HTTP cuando `VITE_ENABLE_LOCAL_SERVER` es `false`.
  - Mock de `localStorage` en entorno `happy-dom` para verificar la persistencia del perfil editado por el visitante.
- **Casos de prueba unitarios** (`tests/unit/publicDemoMode.spec.js` + suite existente):
  1. `isLocalServerEnabled` retorna `false` por defecto / `'false'` y `true` solo con `'true'`.
  2. `DEFAULT_CONFIG` y `EMPTY_PROFILE_KIT` no contienen PII (email, nombre o URLs reales).
  3. `buildProfileKit(config)` genera `formattedBlock` solo con los campos no vacíos y reporta `hasAnyField: false` cuando está vacío.
  4. `generateCoverLetter` funciona con perfil vacío sin imprimir `undefined` ni ubicaciones hardcodeadas, y usa los datos del perfil cuando se proveen.
  5. `useJobStore().syncFromLocalServer()` no llama a `fetch` cuando el modo local está deshabilitado.
  6. Pruebas de componentes (`HeaderBar` muestra `"Modo Demo Público"` cuando `localServerEnabled` es `false`; `JobDetailDrawer` oculta el panel Gemma).
- **Verificación manual / build**:
  - Ejecutar `.\test.cmd` (Vitest) y `.\build.cmd` (`vite build`) verificando que no haya errores ni referencias a PII en `dist/`.

## 5. Riesgos y Consideraciones Técnicas
- **Historial de Git**: Agregar `data/master_cv.json` a `.gitignore` evita futuros commits, pero si el archivo ya fue commiteado previamente, seguirá en el historial hasta que se ejecute `git rm --cached data/master_cv.json` (y opcionalmente limpieza de historial si el repo ya es público).
- **Compatibilidad con tests existentes**: Verificar si algún test actual (ej. en `tests/`) espera valores de `DEFAULT_CONFIG` o `coverLetterGenerator` anteriores y actualizarlos de forma consistente.
