# Especificación: Búsqueda Local, Scoring Semántico y Gestión de Postulaciones

- **ID**: `01-local-job-search`
- **Estado**: Aprobado con requerimientos extendidos
- **Fecha**: 2026-11-12
- **Autor**: Frederick Gonzalez

---

## 1. Objetivo y Resumen
Construir la aplicación local de **Job Matcher Studio** con interfaz en **español**, desarrollada con **Vue 3 con Single File Components (`.vue`)**, **SCSS modular**, **Pinia** y **Vite**. 

La aplicación agregará ofertas de empleo desde **Get on Board** (empleos tech en español/LATAM), **RemoteOK** y **Arbeitnow**, implementará un motor de scoring y priorización con selector de idioma (Todos priorizando español, Solo Español, Solo Inglés), aplicará la regla de modalidad (presencial o remoto para Venezuela; estrictamente remoto para el exterior), y proveerá un **Panel de Configuración** interactivo para ajustar pesos, filtros y umbrales.

---

## 2. Reglas de Negocio / Mecánicas

### RN-01: Ingesta Multi-Fuente con Get on Board
- Conexión a 3 fuentes públicas:
  1. **Get on Board API** (`https://www.getonbrd.com/api/v0/categories/programming/jobs`): Fuente primaria para vacantes tech en español y LATAM.
  2. **RemoteOK API**: Vacantes globales en inglés.
  3. **Arbeitnow API**: Vacantes europeas y remotas globales.
- Normalización unificada al modelo `JobOffer` con detección automática de idioma (`es` | `en`).

### RN-02: Detección y Priorización de Idioma
- **Detección de Idioma**: Análisis semántico de la descripción y título mediante heurística de palabras clave en español (ej. *requisitos, experiencia, empresa, vacante, desarrollo, beneficios, remoto*).
- **Selector de Modo de Idioma**:
  - `todos_priorizar_es`: Muestra todas las ofertas, pero **ordena primero todas las ofertas en español** y luego las ofertas en inglés, ordenadas internamente por su score de afinidad.
  - `solo_es`: Filtra estrictamente mostrando únicamente vacantes redactadas en español.
  - `solo_en`: Muestra únicamente vacantes en inglés.
- El gestor de la interfaz de usuario está íntegramente en español.

### RN-03: Regla Geográfica y Modalidad Presencial / Remota
- **Vacantes en Venezuela**: Pueden ser tanto **remotas como presenciales/híbridas** (ej. Caracas, Miranda, Valencia, Maracaibo).
- **Vacantes en el Exterior**: Deben ser **estrictamente remotas** (`worldwide`, `remote`, `anywhere`, `latam`). Si una vacante extranjera requiere presencia física o ciudadanía estricta (*US Only*, *UK Only*, *Citizenship Required*), se descarta de forma obligatoria.
- **Filtro Estricto de Países Permitidos (Get on Board / ATS)**: Si una oferta limita explícitamente los países de residencia permitidos (`countries: ['Chile']`, `['Colombia']`, `['Argentina']`, `['México']`, etc.) y **no incluye Venezuela** ni es de alcance abierto (*Remote*, *Worldwide*, *LATAM*), el motor la descarta automáticamente para evitar que el usuario intente postular a vacantes bloqueadas por país de residencia en el portal.
- Se otorga un **Bonus Geográfico de +25 puntos** a vacantes que especifiquen `Venezuela` o `Caracas`.

### RN-04: Algoritmo de Scoring y Afinidad Parametrizado
- **Habilidades Primarias** (por defecto +30 título, +15 descripción): `Python`, `Flask`, `Django`, `Angular`, `Vue`, `Nuxt`, `Laravel`, `PHP`, `TypeScript`, `JavaScript`.
- **Habilidades Secundarias** (por defecto +10 título, +5 descripción): `Fullstack`, `Frontend`, `Backend`, `REST API`, `SCSS/Sass`, `Git`.
- **Porcentaje de Afinidad**: Normalizado en escala de 0 a 99% mediante `Math.min(Math.round((score / 60) * 100), 99)`.

### RN-05: Panel de Configuración de Filtros
Panel lateral o modal accesible desde la interfaz que permite:
1. Activar o desactivar fuentes de empleo completas (Get on Board, Remotive, Arbeitnow, RemoteOK).
2. Agregar o remover habilidades primarias y secundarias y modificar sus ponderaciones numéricas.
3. Gestionar la lista de palabras clave de exclusión estricta.
4. Toggle para permitir o bloquear ofertas presenciales en Venezuela (activo por defecto).
5. Configurar el umbral de afinidad mínima predeterminada (slider o selector: 40%, 60%, 80%).
6. Botón de restauración a valores de fábrica del perfil de Frederick Gonzalez.
7. Todos los cambios del panel se guardan automáticamente en `localStorage`.

### RN-06: Filtrado Interactivo por Plataforma
- Selector en la barra de controles para alternar entre todas las bolsas o aislar únicamente ofertas de una plataforma específica (ej. Solo Get on Board, Solo Remotive).

### RN-06: Gestión de Ciclo de Vida y Persistencia (Pinia + LocalStorage)
- Estados por vacante: `nueva`, `guardada`, `postulada`, `descartada`.
- Las ofertas guardadas y postuladas se mantienen en colecciones reactivas de Pinia y se sincronizan con `localStorage`.
- Posibilidad de redactar notas y bitácora de seguimiento por cada postulación.

---

## 3. Escenarios y Criterios de Aceptación (BDD / Gherkin)

### Escenario 1: Priorización de ofertas en español sobre mayor score en inglés
- **Dado** que existen dos vacantes: Vacante A (Inglés, 95% match) y Vacante B (Español, 70% match)
- **Cuando** el usuario tiene activo el modo "Todos (Priorizar Español)"
- **Entonces** Vacante B (Español) debe aparecer antes que Vacante A (Inglés) en el listado
- **Y** ambas deben mostrar su respectiva etiqueta de idioma `[ES]` y `[EN]`.

### Escenario 2: Aceptación de vacante presencial en Caracas
- **Dado** una oferta con título "Desarrollador Python / Django" ubicada presencialmente en "Caracas, Venezuela"
- **Cuando** el motor aplica los filtros de modalidad
- **Entonces** la oferta debe ser admitida
- **Y** debe recibir el bonus geográfico de +25 puntos.

### Escenario 3: Rechazo de vacante presencial en el exterior
- **Dado** una oferta ubicada en "Miami, FL (On-site / US Only)"
- **Cuando** el motor evalúa la oferta extranjera
- **Entonces** debe ser descartada automáticamente por no ser remota internacional.

### Escenario 4: Modificación interactiva de configuración
- **Dado** que el usuario abre el Panel de Configuración
- **Cuando** añade la habilidad "FastAPI" con peso +30 en el stack primario
- **Entonces** el motor de scoring debe recalcular inmediatamente las vacantes
- **Y** las ofertas con FastAPI deben incrementar su porcentaje de afinidad.

---

## 4. Casos Borde y Manejo de Errores
- **Bloqueo CORS en navegador**: Adaptador con fallback automático a proxies CORS para Get on Board, RemoteOK y Arbeitnow.
- **Fallo total de red / APIs caídas**: Dataset de contingencia bilingüe (español e inglés) para permitir evaluar y operar la aplicación sin conexión.
- **Detección ambigua de idioma**: Si una vacante contiene texto mixto, clasificarla según la frecuencia relativa de palabras clave en español.

---

## 5. Fuera de Alcance
- Envío SMTP directo (sigue gobernado por el workflow de n8n).
