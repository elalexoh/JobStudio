/**
 * Renderiza un HTML monocromático de 1 sola columna optimizado para parsers ATS
 * combinando data/master_cv.json con cv_adaptation de la IA (sin alucinaciones).
 */

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const LABELS = {
  en: {
    summary: 'Professional Summary',
    skills: 'Technical Skills',
    coreMatch: 'Core Match',
    experience: 'Professional Experience',
    eduLang: 'Education & Languages',
    languages: 'Languages',
    portfolio: 'Portfolio',
    present: 'Present'
  },
  es: {
    summary: 'Resumen Profesional',
    skills: 'Habilidades Técnicas',
    coreMatch: 'Stack Clave',
    experience: 'Experiencia Profesional',
    eduLang: 'Educación e Idiomas',
    languages: 'Idiomas',
    portfolio: 'Portafolio',
    present: 'Actualidad'
  }
};

/**
 * @param {object} masterCv
 * @param {object} cvAdaptation
 * @param {'en'|'es'} language
 * @returns {string}
 */
export function renderAtsCvHtml(masterCv, cvAdaptation = {}, language = 'en') {
  const lang = language === 'es' ? 'es' : 'en';
  const t = LABELS[lang];
  const basics = masterCv.basics || {};
  const links = basics.links || {};
  const title = cvAdaptation.target_title || basics.title || 'Senior Full Stack Engineer';
  const summary = cvAdaptation.custom_summary || masterCv.summary || '';

  const overridesMap = new Map();
  for (const ov of cvAdaptation.experience_bullet_overrides || []) {
    if (ov?.company && Array.isArray(ov.bullets) && ov.bullets.length > 0) {
      overridesMap.set(ov.company.toLowerCase(), ov.bullets);
    }
  }

  const prioritizedSkills = Array.isArray(cvAdaptation.prioritized_skills) && cvAdaptation.prioritized_skills.length > 0
    ? cvAdaptation.prioritized_skills
    : [];

  const experienceHtml = (masterCv.experience || [])
    .map((exp) => {
      const overrideBullets = overridesMap.get(String(exp.company || '').toLowerCase());
      const bulletsToRender = overrideBullets || (exp.bullets || []).map((b) => b.text);
      const bulletsHtml = bulletsToRender
        .map((b) => `<li>${escapeHtml(b)}</li>`)
        .join('\n');

      const endDateLabel = exp.endDate === 'Present' ? t.present : exp.endDate;
      return `
      <article class="exp-item">
        <div class="exp-header">
          <strong>${escapeHtml(exp.role)}</strong> — ${escapeHtml(exp.company)}
          <span class="exp-dates">${escapeHtml(exp.startDate)} – ${escapeHtml(endDateLabel)} | ${escapeHtml(exp.location || 'Remote')}</span>
        </div>
        <ul>
          ${bulletsHtml}
        </ul>
      </article>`;
    })
    .join('\n');

  const skillsEntries = Object.entries(masterCv.skills || {});
  const skillsHtml = [
    prioritizedSkills.length > 0
      ? `<p class="skill-line"><strong>${t.coreMatch}:</strong> ${escapeHtml(prioritizedSkills.join(', '))}</p>`
      : '',
    ...skillsEntries.map(
      ([cat, items]) => `<p class="skill-line"><strong>${escapeHtml(cat)}:</strong> ${escapeHtml(items.join(', '))}</p>`
    )
  ]
    .filter(Boolean)
    .join('\n');

  const educationHtml = (masterCv.education || [])
    .map(
      (ed) =>
        `<p class="edu-line"><strong>${escapeHtml(ed.degree)}</strong> — ${escapeHtml(ed.institution)} (${escapeHtml(ed.period)}, ${escapeHtml(ed.location)})</p>`
    )
    .join('\n');

  const languagesLine = lang === 'es'
    ? 'Español (Nativo) | Inglés (B1 Intermedio — Lectura Técnica y Comunicación Asíncrona)'
    : (Array.isArray(masterCv.languages) ? masterCv.languages.join(' | ') : '');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(basics.name)} - ${escapeHtml(title)}</title>
  <style>
    @page { size: Letter; margin: 0.55in 0.6in; }
    * { box-sizing: border-box; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10pt;
      line-height: 1.38;
      color: #111111;
      margin: 0;
      padding: 0;
    }
    header { border-bottom: 1.5px solid #111111; padding-bottom: 8px; margin-bottom: 10px; }
    h1 { font-size: 18pt; margin: 0 0 2px 0; letter-spacing: 0.3px; }
    .role-title { font-size: 11.5pt; font-weight: bold; color: #222222; margin: 0 0 4px 0; }
    .contact-line { font-size: 9pt; color: #333333; margin: 2px 0; }
    .contact-line a { color: #111111; text-decoration: none; }
    h2 {
      font-size: 10.5pt;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      border-bottom: 1px solid #cccccc;
      padding-bottom: 2px;
      margin: 11px 0 6px 0;
    }
    p { margin: 0 0 6px 0; }
    .exp-item { margin-bottom: 8px; }
    .exp-header { display: flex; justify-content: space-between; align-items: baseline; font-size: 10pt; margin-bottom: 3px; }
    .exp-dates { font-size: 9pt; color: #333333; }
    ul { margin: 0 0 4px 16px; padding: 0; }
    li { margin-bottom: 2.5px; }
    .skill-line, .edu-line { margin-bottom: 3px; font-size: 9.5pt; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(basics.name)}</h1>
    <p class="role-title">${escapeHtml(title)}</p>
    <p class="contact-line">
      ${escapeHtml(basics.location)} | ${escapeHtml(basics.email)} | ${escapeHtml(basics.phone)}
    </p>
    <p class="contact-line">
      LinkedIn: ${escapeHtml(links.linkedin || '')} | GitHub: ${escapeHtml(links.github || '')} | ${t.portfolio}: ${escapeHtml(links.portfolio || '')}
    </p>
  </header>

  <section>
    <h2>${t.summary}</h2>
    <p>${escapeHtml(summary)}</p>
  </section>

  <section>
    <h2>${t.skills}</h2>
    ${skillsHtml}
  </section>

  <section>
    <h2>${t.experience}</h2>
    ${experienceHtml}
  </section>

  <section>
    <h2>${t.eduLang}</h2>
    ${educationHtml}
    ${languagesLine ? `<p class="edu-line"><strong>${t.languages}:</strong> ${escapeHtml(languagesLine)}</p>` : ''}
  </section>
</body>
</html>`;
}
