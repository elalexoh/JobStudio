# Especificación: Modo Demo Público y Sanitización de Privacidad

- **ID**: `04-public-demo-mode`
- **Estado**: Borrador
- **Fecha**: 2026-11-30

## 1. Objetivo y Resumen
Adaptar **Job Matcher Studio** para su despliegue público en hosting estático (Netlify) evitando la exposición de datos personales (PII) en el repositorio/bundle y ocultando limpiamente las funcionalidades que dependen del servidor local (`server/`), LM Studio/Ollama o Playwright.

El visitante podrá usar de forma autónoma la búsqueda multi-fuente (vía proxies CORS), el motor de afinidad, el tracker local en `localStorage` y el Asistente de Postulación con sus propios datos ingresados en campos vacíos/placeholder. En entorno local, el sistema seguirá funcionando al 100% mediante el flag `VITE_ENABLE_LOCAL_SERVER=true`.

## 2. Reglas de Negocio / Mecánicas
- **RN-01 (Feature Flag de Entorno)**:
  - Se introduce `VITE_ENABLE_LOCAL_SERVER` (booleano en string `'true'` / `'false'`).
  - En producción/Netlify (por defecto si no está definido o es `'false'`), el cliente opera en **Modo Demo Público**: **no** realiza peticiones de arranque a `/api/local/*` (evitando errores 404 en consola).
  - En desarrollo local (`.env` con `VITE_ENABLE_LOCAL_SERVER=true`), el cliente habilita la sincronización con `server/index.js` y muestra las herramientas locales si el servidor responde.
- **RN-02 (Ocultamiento Limpio de Funciones Locales en Modo Público)**:
  - Cuando el modo local esté deshabilitado (o `localServerOnline === false` en modo público), se **ocultan por completo** de la UI:
    - Botón/acciones de ingesta del pipeline ATS local (`runLocalPipeline`) y opciones de bolsas exclusivas del scraper local si no aplican al cliente.
    - Panel y botón de evaluación con Gemma (`evaluateJobWithGemma`).
    - Botón de compilación/descarga de CV PDF (`compileJobCv`).
    - Selector de estados de pipeline del servidor (`Scraped`, `Scored_by_Gemma`, `CV_Adapted`, etc.) en el drawer, conservando el tracker local (`Favorita`, `Postulada`, `Descartada`, notas).
- **RN-03 (Badge de Modo Demo Público)**:
  - Cuando el servidor local esté deshabilitado, [HeaderBar.vue](file:///e:/www/Deeply/Jobs_Studio/src/components/HeaderBar.vue) mostrará un badge discreto `"Modo Demo Público"`.
- **RN-04 (Cero PII en Código Cliente y Datos Editables con Placeholders)**:
  - Se eliminan los datos personales reales (nombre, correo, ubicación personal, URLs de portafolio/GitHub/LinkedIn) de `src/constants/profileKit.js` y `src/constants/defaultConfig.js`.
  - Los valores por defecto de perfil quedan vacíos (`''`) con textos `placeholder` orientativos en la UI.
  - El visitante puede editar sus propios datos de perfil/contacto en la configuración (o asistente) y se persisten en `localStorage`.
  - Si el visitante aún no ha ingresado un dato (ej. email o portafolio), el Asistente de Postulación y el Kit 1-Click usan placeholders neutros o deshabilitan la copia del campo vacío con un aviso claro.
- **RN-05 (Protección de Archivos Privados en Git y Limpieza de Textos)**:
  - Se agrega `data/master_cv.json` a `.gitignore` y se provee `data/master_cv.example.json` anonimizado como plantilla.
  - Se limpian referencias al nombre personal en `package.json` y textos visibles de la UI.

## 3. Escenarios y Criterios de Aceptación (Gherkin / BDD)

### Escenario 1: Carga de la aplicación en Modo Demo Público (Netlify)
- **Dado** que la aplicación se compila sin `VITE_ENABLE_LOCAL_SERVER=true`
- **Cuando** un visitante abre la aplicación en el navegador
- **Entonces** no se realizan llamadas HTTP a `/api/local/*`
- **Y** el header muestra el badge `"Modo Demo Público"` sin ningún nombre personal hardcodeado
- **Y** no son visibles los controles de Gemma, Pipeline local ni compilación de CV PDF.

### Escenario 2: Visitante configura su perfil en `localStorage`
- **Dado** que el visitante abre la app por primera vez en Modo Demo Público
- **Cuando** accede al perfil/configuración o al Asistente de Postulación
- **Entonces** los campos de nombre, rol, email, ubicación y enlaces aparecen vacíos con placeholders descriptivos
- **Y** al guardar sus datos, estos persisten en `localStorage` y alimentan el Kit 1-Click y las cartas/respuestas generadas.

### Escenario 3: Operación normal en Modo Local
- **Dado** que `VITE_ENABLE_LOCAL_SERVER=true` está configurado en `.env` y `server/index.js` está corriendo
- **Cuando** el desarrollador abre la aplicación
- **Entonces** se sincronizan las vacantes locales (`/api/local/jobs`), se habilitan Gemma, Pipeline ATS y Compilación PDF, y el badge de Modo Demo Público no se muestra.

### Escenario 4: Repositorio libre de PII
- **Dado** el archivo `.gitignore` actualizado
- **Cuando** se revisa el árbol versionado del proyecto
- **Entonces** `data/master_cv.json` está ignorado, existe `data/master_cv.example.json` anonimizado, y `package.json`, `profileKit.js` y `defaultConfig.js` no contienen datos personales reales.

## 4. Casos Borde y Manejo de Errores
- **Copia 1-Click con campos vacíos**: Si el visitante hace clic en copiar un campo individual (ej. LinkedIn) o el bloque completo sin haber llenado sus datos, se muestra un toast indicando que complete su perfil primero (evitando copiar texto vacío o `"undefined"`).
- **Configuración previa en `localStorage`**: Si ya existía una configuración guardada en el navegador local del desarrollador, `loadStoredConfig()` la respeta; para visitantes nuevos, parte de los defaults limpios.
- **Modo local configurado pero servidor apagado**: Si `VITE_ENABLE_LOCAL_SERVER=true` pero `server/index.js` no responde, `localServerOnline` permanece `false` y la UI no rompe, ocultando o desactivando las acciones de servidor.

## 5. Fuera de Alcance (Out of Scope)
- Reescribir o limpiar el historial de commits pasados de Git (`git filter-repo` / rebase interactivo).
- Implementar autenticación de usuarios o base de datos remota para guardar perfiles en la nube.
- Migrar Playwright o Gemma a Netlify Functions.
