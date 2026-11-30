# Especificación: Asistente de Postulación Inteligente (1-Click Auto-Fill & Cover Letter)

- **ID**: `02-auto-apply-assistant`
- **Estado**: Borrador (Listo para Confirmación)
- **Fecha**: 2026-11-12
- **Autor**: Frederick Gonzalez

---

## 1. Objetivo y Resumen
Dotar a **Job Matcher Studio** de un módulo asistente que acelere al máximo el proceso de postulación a ofertas de empleo, evitando el bloqueo por mecanismos anti-bot (CAPTCHAs) presentes en portales como Greenhouse, Lever o Get on Board.

El asistente generará automáticamente:
1. Una **Carta de Presentación (Cover Letter) y Pitch Profesional** adaptado dinámicamente a la vacante (en español o inglés según el idioma de la oferta), destacando las tecnologías coincidentes de Frederick Gonzalez.
2. Un botón **1-Click Copy** para copiar instantáneamente al portapapeles todos los datos requeridos por los formularios de empleo (Nombre, Email, Enlaces a LinkedIn, GitHub, Portafolio, Perfil y Ubicación).
3. Opciones de exportación de la carta en formato texto y vista previa editable antes de copiar.

---

## 2. Reglas de Negocio / Mecánicas

### RN-01: Generación Dinámica de Cartas de Presentación
- El motor debe operar **100% en cliente (offline y privado)** sin depender de APIs de pago.
- Si la vacante es en español (`language === 'es'`), genera la carta en español formal.
- Si la vacante es en inglés (`language === 'en'`), genera la carta en inglés profesional (US/UK business standard).
- El texto debe incorporar de forma orgánica:
  - Nombre del puesto y empresa destinataria.
  - El stack tecnológico específico que la vacante requiere y que coincide con Frederick (`python`, `vue`, `laravel`, `angular`, etc.).
  - Mención de disponibilidad remota y flexibilidad horaria (o disponibilidad presencial si es en Caracas).
  - Enlaces directos a Portafolio, GitHub y LinkedIn.

### RN-02: Kit de Datos de Postulación 1-Click
- El asistente debe proveer un botón directo para copiar al portapapeles un resumen estructurado listo para pegar en cajas de texto de reclutadores:
  ```text
  Nombre: Frederick Gonzalez
  Rol: Desarrollador Web Full Stack
  Email: g7.alexander@gmail.com
  Ubicación: Caracas, Venezuela (Disponible Remoto / Presencial VE)
  Portafolio: https://deeply-portfolio.netlify.app
  GitHub: https://github.com/elalexoh
  LinkedIn: https://linkedin.com/in/fred-dev
  ```

### RN-03: Botones Individuales de Copiado Rápido
- Posibilidad de copiar con un solo clic campos individuales para formularios con campos separados (ej. solo el link de LinkedIn, solo el link de GitHub, solo el Portafolio).

### RN-04: Editor y Personalización Previa al Envío
- Dentro del Drawer lateral de detalles, el usuario puede visualizar la carta generada, editarla libremente si desea agregar un matiz adicional, y copiarla lista al portapapeles con confirmación visual (Toast).

### RN-05: Calibración y Límites de Caracteres por Servicio
- **Get on Board**: La carta debe cumplir estrictamente el rango de **300 a 2,000 caracteres**, calibrada por defecto alrededor de 750 a 1,100 caracteres.
- **Pitch Rápido / LinkedIn**: Formato ultra-conciso de **100 a 600 caracteres**.
- **Carta Completa / Email**: Formato extendido de **hasta 2,500 caracteres**.
- La interfaz debe incluir un **contador en vivo de caracteres** con indicador de estado (alerta si es menor a 300 o mayor a 2,000, y confirmación visual cuando está en el rango óptimo).

---

## 3. Escenarios y Criterios de Aceptación (BDD / Gherkin)

### Escenario 1: Generación de Carta de Presentación en Español para vacante de Get on Board
- **Dado** una oferta en español de "Desarrollador Full Stack Python y Vue" en la empresa "TechSol"
- **Cuando** el usuario abre la pestaña "Asistente de Postulación" en el Drawer
- **Entonces** el sistema debe generar una carta en español dirigida al equipo de TechSol
- **Y** debe mencionar explícitamente su experiencia en Python y Vue.js
- **Y** debe incluir los enlaces a su portafolio y GitHub.

### Escenario 2: Generación de Carta de Presentación en Inglés para vacante de RemoteOK
- **Dado** una oferta en inglés de "Senior Backend Developer - Python & Django" en "CloudForge"
- **Cuando** se solicita el pitch de postulación
- **Entonces** la carta debe estar redactada en inglés nativo profesional
- **Y** debe destacar Django, Python y arquitectura de backend.

### Escenario 3: Copiado 1-Click al portapapeles
- **Dado** que el usuario hace clic en "Copiar Datos de Contacto"
- **Cuando** se activa la acción
- **Entonces** los datos de Frederick se copian al portapapeles mediante la API `navigator.clipboard`
- **Y** se despliega una notificación flotante "📋 ¡Datos copiados al portapapeles!".

---

## 4. Casos Borde y Manejo de Errores
- Si el navegador tiene denegado el permiso de portapapeles, proveer fallback seleccionando el texto en un elemento invisible con `document.execCommand('copy')`.
- Si la vacante no especifica el nombre de la empresa, referirse genéricamente como "el equipo de selección" o "the hiring team".

---

## 5. Fuera de Alcance
- Envío masivo automatizado sin supervisión humana (evita sanciones de portales y baneos de ATS).
