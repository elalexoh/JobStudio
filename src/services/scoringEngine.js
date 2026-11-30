// -----------------------------------------------------------------------------
// Scoring Engine & Reglas Geográficas / Restricción de Países - Job Matcher Studio
// -----------------------------------------------------------------------------

import { DEFAULT_CONFIG } from '../constants/defaultConfig.js';
import { detectLanguage } from './languageDetector.js';

/**
 * Evalúa y calcula el match de una oferta frente a la configuración de perfil.
 * @param {object} rawJob - Objeto con datos de la vacante.
 * @param {object} customConfig - Configuración de filtros (opcional, defaults a DEFAULT_CONFIG).
 * @returns {object|null} - Objeto enriquecido con score y metadatos o null si es descartada.
 */
export function evaluateJobOffer(rawJob, customConfig = DEFAULT_CONFIG) {
  if (!rawJob || !rawJob.title) return null;

  const config = { ...DEFAULT_CONFIG, ...customConfig };

  const titleLower = (rawJob.title || '').toLowerCase();
  const descLower = (rawJob.description || '').toLowerCase();
  const locationLower = (rawJob.location || '').toLowerCase();
  const remoteZoneLower = (rawJob.remoteZone || '').toLowerCase();
  const tagsText = Array.isArray(rawJob.tags) ? rawJob.tags.join(' ').toLowerCase() : '';
  const fullText = `${titleLower} ${tagsText} ${descLower}`;

  // 1. Normalizar lista de países
  let countriesList = [];
  if (Array.isArray(rawJob.countries)) {
    countriesList = rawJob.countries.map(c => String(c).trim().toLowerCase());
  } else if (rawJob.countries && typeof rawJob.countries === 'string') {
    countriesList = [rawJob.countries.trim().toLowerCase()];
  }

  // 2. Identificar si es Venezuela
  const isVenezuela = locationLower.includes('venezuela') ||
                      locationLower.includes('caracas') ||
                      countriesList.some(c => c.includes('venezuela'));

  // 3. Determinar si es remota abierta o accesible
  const isExplicitlyRemote = rawJob.isRemote === true ||
                             locationLower.includes('remote') ||
                             locationLower.includes('remoto') ||
                             locationLower.includes('worldwide') ||
                             locationLower.includes('anywhere') ||
                             locationLower.includes('latam') ||
                             locationLower.includes('latin america') ||
                             remoteZoneLower.includes('latam') ||
                             remoteZoneLower.includes('remote');

  // 4. Regla de Modalidad Presencial / Remoto:
  // - Si es en Venezuela: se admite remota o presencial (si allowPresencialVenezuela está activo).
  // - Si es en el Exterior: DEBE ser estrictamente remota. Si es presencial en Chile, Colombia, etc., descartar.
  if (isVenezuela) {
    if (!isExplicitlyRemote && !config.allowPresencialVenezuela) {
      return null;
    }
  } else {
    // Si no es Venezuela y no es remota: DESCARTAR (es presencial en otro país)
    if (!isExplicitlyRemote) {
      return null;
    }
  }

  // 5. Exclusiones explícitas de residencia única (ej. "Chile only", "US Only", "Solo residentes en...")
  if (config.strictCountryFilter && !isVenezuela) {
    const singleCountryExclusions = [
      'chile only', 'solo chile', 'residencia en chile', 'exclusivo chile',
      'colombia only', 'solo colombia', 'residencia en colombia',
      'argentina only', 'solo argentina', 'residencia en argentina',
      'mexico only', 'méxico only', 'solo mexico', 'solo méxico', 'residencia en mexico',
      'spain only', 'españa only', 'solo españa',
      'us only', 'usa only', 'citizens only', 'security clearance', 'uk only', 'eu only'
    ];

    const hasStrictForeignExclusion = singleCountryExclusions.some(keyword => {
      return locationLower.includes(keyword) || 
             remoteZoneLower.includes(keyword) || 
             (titleLower.includes(keyword) && !titleLower.includes('worldwide'));
    });

    if (hasStrictForeignExclusion) {
      return null;
    }

    // Si la lista de países especifica países extranjeros y no incluye 'remote', 'latam' ni 'venezuela'
    if (countriesList.length > 0) {
      const isGlobalOrRemote = countriesList.some(c => 
        c.includes('remote') || c.includes('remoto') || c.includes('venezuela') || 
        c.includes('latam') || c.includes('latin') || c.includes('worldwide') || c.includes('anywhere')
      );
      if (!isGlobalOrRemote) {
        return null;
      }
    }
  }

  // 6. Algoritmo de Afinidad por Stack
  let score = 0;
  const matchedSkills = [];

  // Primarias
  for (const skill of config.primarySkills) {
    const sName = skill.name.toLowerCase();
    if (titleLower.includes(sName)) {
      score += skill.weightTitle;
      if (!matchedSkills.includes(skill.name)) matchedSkills.push(skill.name);
    } else if (fullText.includes(sName)) {
      score += skill.weightDesc;
      if (!matchedSkills.includes(skill.name)) matchedSkills.push(skill.name);
    }
  }

  // Secundarias
  for (const skill of config.secondarySkills) {
    const sName = skill.name.toLowerCase();
    if (titleLower.includes(sName)) {
      score += skill.weightTitle;
      if (!matchedSkills.includes(skill.name)) matchedSkills.push(skill.name);
    } else if (fullText.includes(sName)) {
      score += skill.weightDesc;
      if (!matchedSkills.includes(skill.name)) matchedSkills.push(skill.name);
    }
  }

  // Bonus Geográfico
  if (isVenezuela) {
    score += config.geoBonusCaracasVe;
    matchedSkills.push('📍 Caracas / VE');
  }

  // Umbral mínimo de score
  if (score < config.minScoreThreshold || matchedSkills.length === 0) {
    return null;
  }

  // Normalizar porcentaje (60 puntos = 100%)
  const matchPercentage = Math.min(Math.round((score / 60) * 100), 99);

  // Detección de idioma
  const language = rawJob.language || detectLanguage(fullText);

  return {
    ...rawJob,
    language,
    isVenezuela,
    isRemote: isExplicitlyRemote,
    score,
    matchPercentage,
    matchedSkills
  };
}
