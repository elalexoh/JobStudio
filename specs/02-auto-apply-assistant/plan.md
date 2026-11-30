# Plan Técnico: Asistente de Postulación Inteligente (1-Click Auto-Fill & Cover Letter)

- **ID**: `02-auto-apply-assistant`
- **Estado**: Aprobado
- **Fecha**: 2026-11-12
- **Autor**: Frederick Gonzalez

---

## 1. Arquitectura Técnica

```mermaid
flowchart TD
    subgraph Drawer_UI["JobDetailDrawer.vue"]
        Tabs["Pestañas de Navegación:\n1. Descripción & Notas\n2. 🚀 Asistente de Postulación"]
        AssistantComp["ApplicationAssistant.vue"]
    end

    subgraph Assistant_Features["Funcionalidades del Asistente"]
        KitBar["QuickCopyBar.vue\n(1-Click copiar todos los datos o enlaces individuales)"]
        LetterPreview["CoverLetterEditor.vue\n(Generación bilingüe ES/EN, edición en vivo y botón copiar)"]
    end

    subgraph Service_Layer["Capa de Servicios & Helpers"]
        Generator["coverLetterGenerator.js\n(Plantillas dinámicas con interpolación de stack y empresa)"]
        Clipboard["clipboardHelper.js\n(API navigator.clipboard con fallback seguro)"]
        ProfileData["profileKit.js\n(Datos de contacto de Frederick: LinkedIn, GitHub, etc.)"]
    end

    subgraph Vitest_Suite["Pruebas Unitarias"]
        LetterTest["coverLetterGenerator.spec.js"]
    end

    Drawer_UI --> AssistantComp
    AssistantComp --> KitBar & LetterPreview
    LetterPreview --> Generator
    KitBar & LetterPreview --> Clipboard
    Generator & KitBar --> ProfileData

    Generator -.-> LetterTest
```

---

## 2. Contrato del Perfil de Postulación (`ProfileKit`)

```typescript
interface CandidateProfileKit {
  fullName: string;            // 'Frederick Gonzalez'
  role: string;                // 'Desarrollador Web Full Stack'
  email: string;               // 'g7.alexander@gmail.com'
  location: string;            // 'Caracas, Venezuela (Disponible Remoto / Presencial VE)'
  portfolioUrl: string;        // 'https://deeply-portfolio.netlify.app'
  githubUrl: string;           // 'https://github.com/elalexoh'
  linkedinUrl: string;         // 'https://linkedin.com/in/fred-dev'
  summaryEs: string;
  summaryEn: string;
}
```

---

## 3. Estructura de Archivos a Crear / Modificar

- `src/constants/profileKit.js`: Datos consolidados de contacto de Frederick Gonzalez.
- `src/services/coverLetterGenerator.js`: Motor generador de cartas y pitches bilingües (ES / EN) adaptados a la vacante.
- `src/services/clipboardHelper.js`: Función de copiado al portapapeles con fallback para compatibilidad completa en navegadores.
- `src/components/ApplicationAssistant.vue`: Componente interactivo con kit de copiado 1-Click y editor de carta de presentación.
- `src/components/JobDetailDrawer.vue`: Actualización para incorporar el selector de pestañas ("Descripción & Notas" / "🚀 Asistente").
- `tests/unit/coverLetterGenerator.spec.js`: Pruebas unitarias para validar la redacción en español e inglés y la inclusión de skills.

---

## 4. Estrategia de Testing

- Verificar que una vacante con idioma `'es'` genere saludo en español, mencione el nombre de la empresa y liste las tecnologías coincidentes.
- Verificar que una vacante con idioma `'en'` genere saludo en inglés profesional e inserte los enlaces al portafolio y GitHub.
- Verificar el reemplazo seguro cuando el nombre de la empresa no esté disponible.
