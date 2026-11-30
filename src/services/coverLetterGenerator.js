// -----------------------------------------------------------------------------
// Generador Dinámico de Cartas de Presentación y Respuestas de Interés
// -----------------------------------------------------------------------------

import { buildProfileKit } from '../constants/profileKit.js';

export const SERVICE_LIMITS = {
  getonbrd: {
    name: 'Get on Board',
    min: 300,
    max: 2000,
    recommended: '300 a 2,000 caracteres'
  },
  short: {
    name: 'Pitch Rápido / LinkedIn',
    min: 100,
    max: 600,
    recommended: '100 a 600 caracteres'
  },
  full: {
    name: 'Carta Completa / Email',
    min: 300,
    max: 2500,
    recommended: 'Hasta 2,500 caracteres'
  }
};

/**
 * Sanitiza el nombre de la empresa para evitar textos genéricos como "Get on board" o "Confidencial".
 */
export function sanitizeCompanyName(company = '', isSpanish = true) {
  if (!company || typeof company !== 'string') {
    return isSpanish ? 'su empresa' : 'your company';
  }

  const clean = company.trim();
  const lower = clean.toLowerCase();

  if (
    lower.includes('get on board') || 
    lower.includes('getonbrd') || 
    lower.includes('remoteok') || 
    lower.includes('arbeitnow') || 
    lower.includes('confidencial') || 
    lower === 'empresa contratante'
  ) {
    return isSpanish ? 'su empresa' : 'your company';
  }

  return clean;
}

/**
 * Genera una respuesta persuasiva a "¿Por qué te interesa trabajar en [Empresa]?"
 * con control estricto de longitud para campos con maxlength (200, 300, 500 car.).
 * @param {object} job - Datos de la vacante.
 * @param {string} overrideCompany - Nombre de empresa opcional.
 * @param {'micro' | 'short' | 'standard'} lengthPreset - Preset de longitud.
 * @returns {string}
 */
export function generateInterestReason(job, overrideCompany = null, lengthPreset = 'short') {
  if (!job) return '';

  const isSpanish = job.language === 'es';
  const rawCompany = overrideCompany || job.company;
  const company = sanitizeCompanyName(rawCompany, isSpanish);

  const cleanSkills = (job.matchedSkills || [])
    .filter(s => !s.includes('📍'))
    .map(s => s.charAt(0).toUpperCase() + s.slice(1));

  const primarySkillsList = cleanSkills.slice(0, 3).join(', ') || (isSpanish ? 'Python y Vue' : 'Python & Vue');

  // 1. Preset Micro (< 190 caracteres) - Para preguntas con maxlength="200" o "250"
  if (lengthPreset === 'micro') {
    if (isSpanish) {
      return `Me motiva ${company} por su impacto tecnológico. Como Full Stack especializado en ${primarySkillsList}, aporto soluciones escalables, código limpio y valor inmediato a su equipo.`;
    }
    return `Excited about ${company}'s tech vision. As a Full Stack Dev skilled in ${primarySkillsList}, I deliver scalable code, solid engineering, and immediate value to your team.`;
  }

  // 2. Preset Short (< 290 caracteres) - Para preguntas con maxlength="300"
  if (lengthPreset === 'short') {
    if (isSpanish) {
      return `Me interesa unirme a ${company} por su enfoque en digitalización e innovación. Como Desarrollador Web Full Stack con experiencia en ${primarySkillsList}, puedo aportar arquitecturas escalables, diseño de APIs robustas y compromiso con la excelencia técnica.`;
    }
    return `I am eager to join ${company} because of your focus on modern digital solutions. As a Full Stack Developer with expertise in ${primarySkillsList}, I can deliver scalable backend architectures, robust APIs, and clean engineering practices.`;
  }

  // 3. Preset Standard (< 480 caracteres) - Para preguntas con maxlength="500"
  if (isSpanish) {
    return `Me motiva profundamente ${company} por su innovación tecnológica y resolución de problemas reales. Como Desarrollador Full Stack con experiencia en ${primarySkillsList}, me apasiona construir plataformas escalables y de alto rendimiento. Veo en ${company} el entorno ideal para aportar mi trayectoria en desarrollo web, buenas prácticas y resolución ágil de retos técnicos.`;
  }

  return `I am genuinely excited about ${company} because of your focus on building impactful, modern software. As a Full Stack Developer experienced in ${primarySkillsList}, I thrive on designing scalable backend systems and high-performance interfaces, contributing directly to scaling your product.`;
}

/**
 * Genera una carta adaptada al formato/longitud del servicio destinatario.
 * @param {object} job - Datos de la vacante.
 * @param {string} format - 'getonbrd' | 'short' | 'full'
 * @param {string} overrideCompany - Nombre de empresa manual opcional.
 * @param {object} profileInput - Perfil/configuración del candidato.
 * @returns {string} - Texto adaptado dentro de los límites estrictos.
 */
export function generateCoverLetter(job, format = 'getonbrd', overrideCompany = null, profileInput = {}) {
  if (!job) return '';

  const profile = profileInput?.hasAnyField !== undefined ? profileInput : buildProfileKit(profileInput);
  const isSpanish = job.language === 'es';
  const rawCompany = overrideCompany || job.company;
  const companyName = sanitizeCompanyName(rawCompany, isSpanish);

  const title = job.title || (isSpanish ? 'el cargo' : 'the role');

  const cleanSkills = (job.matchedSkills || [])
    .filter(s => !s.includes('📍'))
    .map(s => s.charAt(0).toUpperCase() + s.slice(1));

  const skillsText = cleanSkills.length > 0 
    ? cleanSkills.join(', ') 
    : (isSpanish ? 'Python, Vue.js, PHP y TypeScript' : 'Python, Vue.js, PHP, and TypeScript');

  const displayName = profile.fullName || (isSpanish ? '[Tu Nombre]' : '[Your Name]');
  const displayRole = profile.role || (isSpanish ? 'Desarrollador Web Full Stack' : 'Full Stack Web Developer');
  const displayEmail = profile.email || '';
  const locationPhraseEs = profile.location
    ? `Radicado en ${profile.location}, cuento con disponibilidad inmediata en modalidad 100% remota.`
    : 'Cuento con disponibilidad inmediata para colaborar en modalidad 100% remota.';
  const locationPhraseEn = profile.location
    ? `Based in ${profile.location}, I have full immediate availability for 100% remote collaboration across international time zones.`
    : 'I have full immediate availability for 100% remote collaboration across international time zones.';

  const linksList = [];
  if (profile.portfolioUrl) linksList.push(`- ${isSpanish ? 'Portafolio' : 'Portfolio'}: ${profile.portfolioUrl}`);
  if (profile.githubUrl) linksList.push(`- GitHub: ${profile.githubUrl}`);
  if (profile.linkedinUrl) linksList.push(`- LinkedIn: ${profile.linkedinUrl}`);
  const linksSection = linksList.length > 0
    ? `\n${isSpanish ? 'Enlaces de contacto:' : 'Links:'}\n${linksList.join('\n')}\n`
    : '';

  const signatureLine = displayEmail ? `${displayName} | ${displayEmail}` : displayName;

  // 1. Formato Pitch Rápido (< 450 car.)
  if (format === 'short') {
    const shortLinks = [
      profile.portfolioUrl ? `${isSpanish ? 'Portafolio' : 'Portfolio'}: ${profile.portfolioUrl}` : '',
      profile.githubUrl ? `GitHub: ${profile.githubUrl}` : ''
    ].filter(Boolean).join(' | ');
    const linksSuffix = shortLinks ? ` ${shortLinks}.` : '';

    if (isSpanish) {
      return `Hola equipo de ${companyName}. Me postulo a ${title}. Cuento con experiencia sólida en ${skillsText}, creando soluciones web robustas y escalables.${linksSuffix} Saludos, ${displayName}.`;
    }
    return `Hi ${companyName} team. Applying for ${title}. I have solid experience in ${skillsText}, building scalable and maintainable web applications.${linksSuffix} Best, ${displayName}.`;
  }

  // 2. Formato Get on Board (Calibrado en ~600 a 750 caracteres, muy por debajo de los 2000 máximos)
  if (format === 'getonbrd') {
    if (isSpanish) {
      return `Estimado equipo de ${companyName},

Me postulo a la posición de ${title}. Me interesa sumarme a ${companyName} por su enfoque en la innovación tecnológica y el desarrollo de plataformas confiables y escalables.

Como ${displayRole} con experiencia en ${skillsText}, me especializo en la construcción de APIs RESTful, diseño de arquitecturas robustas e interfaces reactivas y mantenibles.

${locationPhraseEs}
${linksSection}
Quedo a su disposición para conversar en una entrevista técnica.

Atentamente,
${signatureLine}`;
    }

    return `Dear ${companyName} Hiring Team,

I am writing to apply for the ${title} position. I am excited to join ${companyName} because of your commitment to technological innovation and building dependable platforms.

As a ${displayRole} skilled in ${skillsText}, I specialize in building robust RESTful APIs, scalable backend systems, and responsive user interfaces.

${locationPhraseEn}
${linksSection}
I look forward to discussing how my experience can benefit ${companyName}.

Best regards,
${signatureLine}`;
  }

  // 3. Formato Completo / Email extendido
  if (isSpanish) {
    return `Estimado equipo de selección de ${companyName},

Le escribo con gran entusiasmo para presentar mi postulación a la posición de ${title}. 

¿Por qué me interesa formar parte de ${companyName}?
Me motiva profundamente su enfoque en la digitalización, innovación y resolución de problemas a través de software de calidad. Como ${displayRole} con experiencia en ${skillsText}, veo en ${companyName} el entorno idóneo para sumar mi trayectoria técnica en arquitecturas escalables, APIs RESTful y diseño de interfaces reactivas y modernas.

Mi metodología de trabajo prioriza el código limpio, la mantenibilidad, el testing automatizado y la resolución ágil de requerimientos de negocio. ${locationPhraseEs}
${linksSection}
Agradezco de antemano el tiempo dedicado a revisar mi perfil y quedo a su entera disposición para coordinar una entrevista técnica.

Atentamente,
${displayName}
${displayRole}${displayEmail ? `\n${displayEmail}` : ''}`;
  }

  return `Dear Hiring Team at ${companyName},

I am writing to express my strong interest in the ${title} position. 

Why am I interested in joining ${companyName}?
I am genuinely excited about your commitment to building high-performance, modern software solutions. As a ${displayRole} with solid hands-on experience in ${skillsText}, I am confident that my background in designing scalable backend architectures, testable APIs, and maintainable user interfaces can drive immediate value for ${companyName}.

I take pride in following engineering best practices, Spec-Driven Development principles, and solving complex problems with pragmatism. ${locationPhraseEn}
${linksSection}
Thank you for your time and consideration. I look forward to the opportunity to discuss how my skill set aligns with ${companyName}'s roadmap.

Best regards,
${displayName}
${displayRole}${displayEmail ? `\n${displayEmail}` : ''}`;
}
