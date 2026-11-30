# 💼 Job Matcher Studio

> **Plataforma de Búsqueda Activa, Scoring Semántico y Gestión de Empleo**  
> Diseñada para el perfil profesional de **Frederick Gonzalez** (Desarrollador Web Full Stack: Python, Vue.js, PHP, Angular, TypeScript).  
> Desarrollada bajo metodología **Spec-Driven Development (SDD)** con **Vue 3 (SFC .vue)**, **Pinia**, **SCSS modular** y **Vite**.

---

## 📂 Estructura del Proyecto

```text
Jobs_Studio/
├── docs/
│   └── contexto_proyecto.md       # Base de conocimiento viva del proyecto (SDD Fase 0)
├── specs/
│   └── 01-local-job-search/       # Especificación técnica, arquitectura y tareas
│       ├── spec.md                # Requerimientos funcionales y criterios BDD
│       ├── plan.md                # Plan técnico y diseño de componentes
│       └── tasks.md               # Registro de tareas atómicas de implementación
├── src/
│   ├── assets/
│   │   └── styles/                # Arquitectura modular SCSS (Sin Tailwind)
│   │       ├── _variables.scss    # Tokens de diseño (paleta, espaciados, sombras)
│   │       ├── _mixins.scss       # Mixins para responsive, flex/grid y tarjetas
│   │       ├── _base.scss         # Resets tipográficos y container
│   │       └── main.scss          # Importador maestro SCSS
│   ├── components/                # Componentes Vue 3 SFC (.vue)
│   │   ├── HeaderBar.vue          # Barra superior con marca y botón de configuración
│   │   ├── StatsDashboard.vue     # Contadores en vivo (Compatibles, Español, Matches altos, etc.)
│   │   ├── SearchFilters.vue      # Buscador, Selector de Idioma (3 modos) y pestañas
│   │   ├── JobCard.vue            # Tarjeta de oferta con badges [ES]/[EN], score y acciones
│   │   ├── ConfigModal.vue        # Panel de edición de pesos, exclusiones y toggles
│   │   ├── JobDetailDrawer.vue    # Panel lateral deslizable con detalle y bitácora de notas
│   │   └── ToastNotify.vue        # Notificaciones flotantes de feedback
│   ├── stores/
│   │   └── jobStore.js            # Store centralizado de Pinia y persistencia en localStorage
│   ├── services/                  # Lógica de dominio y adaptadores de API
│   │   ├── languageDetector.js    # Detección semántica de idioma (es / en)
│   │   ├── scoringEngine.js       # Motor de scoring por stack y reglas geográficas
│   │   ├── getOnBrdAdapter.js     # Adaptador de Get on Board API (LATAM / Español)
│   │   ├── remotiveAdapter.js     # Adaptador de Remotive API (Global / 100% Gratis)
│   │   ├── remoteOkAdapter.js     # Adaptador de RemoteOK API (Global / Inglés)
│   │   ├── arbeitnowAdapter.js    # Adaptador de Arbeitnow API (Europa / Remoto)
│   │   ├── corsProxy.js           # Mecanismo de contingencia CORS para navegador
│   │   └── defaultDataset.js      # Dataset de contingencia bilingüe para modo offline
│   ├── constants/
│   │   └── defaultConfig.js       # Configuración inicial del perfil de Frederick Gonzalez
│   ├── App.vue                    # Orquestador raíz de la interfaz
│   └── main.js                    # Punto de entrada de Vue 3 + Pinia
├── tests/                         # Suite de Pruebas Unitarias y Componentes (Vitest)
│   ├── fixtures/                  # Payloads simulados de APIs (getonbrd, remoteok, arbeitnow)
│   ├── unit/
│   │   ├── languageDetector.spec.js # Pruebas del detector de idioma
│   │   ├── scoringEngine.spec.js    # Pruebas de pesos, bonus VE y exclusión US-Only
│   │   └── jobStore.spec.js         # Pruebas de store, orden prioritario y persistencia
│   └── components/
│       └── JobCard.spec.js        # Pruebas de renderizado de componentes
├── dev.cmd                        # Script corto de ejecución: npm run dev
├── test.cmd                       # Script corto de pruebas: npm test
├── build.cmd                      # Script corto de compilación: npm run build
├── job_matcher_workflow.json      # Pipeline n8n original de automatización diaria
├── package.json                   # Dependencias y scripts
├── vite.config.js                 # Configuración de Vite
├── vitest.config.js               # Configuración de Vitest
└── README.md
```

---

## ⚡ Comandos Rápidos (Clean CLI)

Para iniciar el servidor local de desarrollo:
```cmd
.\dev.cmd
```
*(O mediante `npm run dev`). La aplicación abrirá automáticamente en `http://localhost:3000`.*

Para ejecutar la suite de pruebas unitarias y componentes:
```cmd
.\test.cmd
```
*(O mediante `npm test`).*

Para compilar para producción:
```cmd
.\build.cmd
```

---

## 🌟 Características de la Aplicación

1. **Priorización y Detección de Idioma**:
   - Selector en 3 estados:
     - 🇪🇸 **Priorizar Español (Todos)**: Ordena primero todas las vacantes en español (Get on Board / LATAM) por puntaje de match, seguidas por las vacantes en inglés.
     - 🇪🇸 **Solo Español**: Filtra de forma estricta las ofertas redactadas en español.
     - 🇬🇧 **Solo Inglés**: Muestra únicamente vacantes en inglés.
   - Toda la interfaz del gestor de empleos está en **español**.
2. **Reglas Geográficas y de Modalidad**:
   - **Venezuela**: Se admiten vacantes tanto **remotas como presenciales** en Caracas u otras ciudades. Reciben un **bonus geográfico de +25 puntos**.
   - **Exterior**: Se exige de forma estricta que sean **100% remotas**. Se descartan automáticamente ofertas con restricciones de residencia (*US Only*, *Citizens Only*).
3. **Panel de Configuración de Filtros**:
   - Accesible desde el botón **⚙️ Filtros & Pesos** en el Header.
   - Permite añadir o editar habilidades primarias y secundarias con sus pesos numéricos.
   - Permite gestionar palabras clave de exclusión estricta.
   - Toggle para permitir o bloquear vacantes presenciales en Venezuela.
   - Guardado automático en `localStorage` y recálculo instantáneo de afinidad.
4. **Bitácora y Seguimiento de Postulaciones**:
   - Drawer lateral para leer la descripción detallada de la vacante.
   - Campo de notas personales persistente para anotar fechas de envío, salario negociado o enlaces de entrevistas.
   - Pestañas para filtrar entre *Todas*, *⭐ Guardadas*, *🚀 Postuladas* y *🗑️ Descartadas*.
   - Botón para exportar las vacantes activas en formato JSON.

---

## 🔄 Automatización de Fondo con n8n (Opcional)

Si deseas recibir un correo diario a las 9:00 AM con las mejores ofertas directamente en tu bandeja de entrada:
- Importa el archivo [`job_matcher_workflow.json`](file:///E:/www/Deeply/Jobs_Studio/job_matcher_workflow.json) en tu instancia de n8n.
- Configura tus credenciales SMTP de Gmail según el instructivo original.
