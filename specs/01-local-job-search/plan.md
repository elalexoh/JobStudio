# Plan Técnico: Búsqueda Local, Scoring Semántico y Gestión de Postulaciones

- **ID**: `01-local-job-search`
- **Estado**: Aprobado
- **Fecha**: 2026-11-12
- **Autor**: Frederick Gonzalez

---

## 1. Arquitectura Técnica

```mermaid
flowchart TD
    subgraph UI_Components["Componentes Vue 3 SFC (SCSS Scoped/Modular)"]
        App["App.vue (Layout Principal)"]
        HeaderBar["HeaderBar.vue (Navbar, Acciones, Modal Config)"]
        StatsDashboard["StatsDashboard.vue (Métricas Clave)"]
        SearchFilters["SearchFilters.vue (Buscador, Modo Idioma, Tabs)"]
        JobCard["JobCard.vue (Tarjeta con Score, Badges, Botones)"]
        ConfigModal["ConfigModal.vue (Editor de Pesos, Exclusiones y Toggles)"]
        JobDetailDrawer["JobDetailDrawer.vue (Detalle completo y Notas)"]
        ToastNotify["ToastNotify.vue (Feedback Flotante)"]
    end

    subgraph Pinia_Store["Gestión de Estado (Pinia)"]
        JobStore["useJobStore()\n- jobs: JobOffer[]\n- config: FilterConfig\n- languageMode: 'todos' | 'solo_es' | 'solo_en'\n- tracker: { saved, applied, discarded, notes }\n- computed: filteredJobs, stats"]
    end

    subgraph Engine_Services["Capa de Servicios y Lógica"]
        GetOnBrd["getOnBrdAdapter.js (API Get on Board - ES)"]
        RemoteOk["remoteOkAdapter.js (API RemoteOK - EN)"]
        Arbeitnow["arbeitnowAdapter.js (API Arbeitnow - EN)"]
        LanguageDetector["languageDetector.js (Heurística ES/EN)"]
        ScoringEngine["scoringEngine.js (Cálculo de pesos y geo filtros)"]
        StorageAdapter["storageAdapter.js (Sincronización con localStorage)"]
    end

    subgraph Test_Suite["Pruebas Unitarias & Mocks (Vitest)"]
        MatcherTest["scoringEngine.spec.js"]
        LanguageTest["languageDetector.spec.js"]
        StoreTest["jobStore.spec.js"]
        ComponentTest["JobCard.spec.js"]
        Fixtures["fixtures/ (getonbrd.json, remoteok.json, arbeitnow.json)"]
    end

    App --> HeaderBar
    App --> StatsDashboard
    App --> SearchFilters
    App --> JobCard
    App --> ConfigModal
    App --> JobDetailDrawer
    App --> ToastNotify

    HeaderBar & StatsDashboard & SearchFilters & JobCard & ConfigModal & JobDetailDrawer --> JobStore

    JobStore --> ScoringEngine
    JobStore --> StorageAdapter
    JobStore --> GetOnBrd & RemoteOk & Arbeitnow
    GetOnBrd & RemoteOk & Arbeitnow --> LanguageDetector

    ScoringEngine -.-> MatcherTest
    LanguageDetector -.-> LanguageTest
    JobStore -.-> StoreTest
    JobCard -.-> ComponentTest
    Fixtures -.-> MatcherTest
```

---

## 2. Modelos de Datos

### Modelo de Oferta Unificada (`JobOffer`)
```typescript
interface JobOffer {
  id: string;
  title: string;
  company: string;
  url: string;
  location: string;
  isRemote: boolean;
  isVenezuela: boolean;
  isPresencialVenezuela: boolean;
  salary: string;
  tags: string[];
  description: string;
  source: 'Get on Board' | 'RemoteOK' | 'Arbeitnow' | string;
  language: 'es' | 'en';
  date: string;
  score: number;
  matchPercentage: number;
  matchedSkills: string[];
  userStatus: 'new' | 'saved' | 'applied' | 'discarded';
  notes?: string;
}
```

### Modelo de Configuración de Filtros (`FilterConfig`)
```typescript
interface FilterConfig {
  primarySkills: { name: string; weightTitle: number; weightDesc: number }[];
  secondarySkills: { name: string; weightTitle: number; weightDesc: number }[];
  geoBonusCaracasVe: number; // Por defecto: 25
  allowPresencialVenezuela: boolean; // Por defecto: true
  minMatchThreshold: number; // Por defecto: 15
  excludeKeywords: string[]; // ['us only', 'usa only', 'citizens only', 'security clearance', 'uk only']
}
```

---

## 3. Estructura de Archivos a Crear / Modificar

```text
Jobs_Studio/
├── package.json                   # Dependencias: vue, pinia, sass, vite, vitest, @vue/test-utils
├── vite.config.js                 # Configuración de Vite con vue plugin
├── vitest.config.js               # Configuración de Vitest con jsdom
├── index.html                     # Entry point HTML de Vite
├── src/
│   ├── main.js                    # Inicialización de Vue 3 + Pinia
│   ├── App.vue                    # Orquestador principal
│   ├── assets/
│   │   └── styles/                # Arquitectura SCSS modular
│   │       ├── _variables.scss    # Tokens de diseño (paleta, espaciados, bordes)
│   │       ├── _mixins.scss       # Mixins para responsive, botones y tarjetas
│   │       ├── _base.scss         # Resets tipográficos y container
│   │       └── main.scss          # Importador maestro
│   ├── components/                # SFCs de Vue
│   │   ├── HeaderBar.vue          # Barra superior con marca y botón de configuración
│   │   ├── StatsDashboard.vue     # Indicadores (Total, Matches altos, Guardadas, Postuladas)
│   │   ├── SearchFilters.vue      # Buscador, Selector de Idioma (3 estados), Pestañas
│   │   ├── JobCard.vue            # Tarjeta de oferta con badges, score y acciones
│   │   ├── ConfigModal.vue        # Modal de edición de parámetros de filtrado y pesos
│   │   ├── JobDetailDrawer.vue    # Panel lateral con descripción completa y notas
│   │   └── ToastNotify.vue        # Componente de notificaciones flotantes
│   ├── stores/
│   │   └── jobStore.js            # Store reactivo con acciones y persistencia
│   ├── services/
│   │   ├── languageDetector.js    # Detección heurística de idioma (es / en)
│   │   ├── scoringEngine.js       # Algoritmo de afinidad y validación de reglas geo
│   │   ├── getOnBrdAdapter.js     # Adaptador Get on Board API
│   │   ├── remoteOkAdapter.js     # Adaptador RemoteOK API
│   │   ├── arbeitnowAdapter.js    # Adaptador Arbeitnow API
│   │   ├── corsProxy.js           # Mecanismo de fallback transparente para CORS
│   │   └── defaultDataset.js      # Datos de prueba bilingües para modo offline
│   └── constants/
│       └── defaultConfig.js       # Valores base del perfil de Frederick Gonzalez
└── tests/
    ├── fixtures/                  # Mocks estáticos de APIs
    │   ├── getonbrd.json
    │   ├── remoteok.json
    │   └── arbeitnow.json
    ├── unit/
    │   ├── scoringEngine.spec.js  # Pruebas de pesos, exclusiones y geo bonus
    │   ├── languageDetector.spec.js # Pruebas de clasificación ES vs EN
    │   └── jobStore.spec.js       # Pruebas de filtrado por modo de idioma y orden
    └── components/
        └── JobCard.spec.js        # Prueba de renderizado de badges y eventos
```

---

## 4. Estrategia de Testing y Aislamiento

1. **Fixtures Deterministas**:
   - `tests/fixtures/getonbrd.json`: Oferta en español de desarrollador Python/Vue en Caracas y ofertas remotas LATAM.
   - `tests/fixtures/remoteok.json`: Ofertas en inglés remotas y con restricción "US Only".
   - `tests/fixtures/arbeitnow.json`: Ofertas europeas y remotas.
2. **Casos de Prueba Clave**:
   - `languageDetector`: Reconocer textos en español vs inglés.
   - `scoringEngine`: Verificar descarte de "US Only", admisión de presencial en Caracas, y cálculo exacto de puntajes.
   - `jobStore`: Verificar que en modo `todos_priorizar_es`, las ofertas con `language === 'es'` queden al tope de la lista.
   - `storage`: Validar que las notas y postulaciones se guarden y restauren desde `localStorage`.

---

## 5. Criterios de Aceptación del Plan
- Todo el código de presentación reside en archivos `.vue` con bloques `<template>`, `<script setup>` y `<style lang="scss">`.
- La suite de pruebas de Vitest ejecuta y aprueba el 100% de los tests unitarios.
- La aplicación corre de forma fluida con `npm run dev` / `npx vite`.
