// -----------------------------------------------------------------------------
// Configuración por defecto de Job Matcher Studio - Perfil de Frederick Gonzalez
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  candidateName: 'Frederick Gonzalez',
  candidateRole: 'Desarrollador Web Full Stack',
  email: 'g7.alexander@gmail.com',
  candidateCountry: 'Venezuela',

  // Fuentes de empleo activas (RemoteOK desactivado por defecto por redirigir a intermediarios de pago)
  enabledSources: {
    getonbrd: true,
    remotive: true,
    arbeitnow: true,
    remoteok: false
  },

  // Habilidades Primarias con pesos configurables
  primarySkills: [
    { name: 'python', weightTitle: 30, weightDesc: 15 },
    { name: 'flask', weightTitle: 30, weightDesc: 15 },
    { name: 'django', weightTitle: 30, weightDesc: 15 },
    { name: 'angular', weightTitle: 30, weightDesc: 15 },
    { name: 'vue', weightTitle: 30, weightDesc: 15 },
    { name: 'vuejs', weightTitle: 30, weightDesc: 15 },
    { name: 'vue.js', weightTitle: 30, weightDesc: 15 },
    { name: 'nuxt', weightTitle: 30, weightDesc: 15 },
    { name: 'nuxtjs', weightTitle: 30, weightDesc: 15 },
    { name: 'laravel', weightTitle: 30, weightDesc: 15 },
    { name: 'php', weightTitle: 30, weightDesc: 15 },
    { name: 'typescript', weightTitle: 30, weightDesc: 15 },
    { name: 'javascript', weightTitle: 30, weightDesc: 15 }
  ],

  // Habilidades Secundarias con pesos configurables
  secondarySkills: [
    { name: 'fullstack', weightTitle: 10, weightDesc: 5 },
    { name: 'full stack', weightTitle: 10, weightDesc: 5 },
    { name: 'full-stack', weightTitle: 10, weightDesc: 5 },
    { name: 'frontend', weightTitle: 10, weightDesc: 5 },
    { name: 'front end', weightTitle: 10, weightDesc: 5 },
    { name: 'backend', weightTitle: 10, weightDesc: 5 },
    { name: 'back end', weightTitle: 10, weightDesc: 5 },
    { name: 'rest api', weightTitle: 10, weightDesc: 5 },
    { name: 'restful', weightTitle: 10, weightDesc: 5 },
    { name: 'sass', weightTitle: 10, weightDesc: 5 },
    { name: 'scss', weightTitle: 10, weightDesc: 5 },
    { name: 'html5', weightTitle: 10, weightDesc: 5 },
    { name: 'css3', weightTitle: 10, weightDesc: 5 },
    { name: 'git', weightTitle: 10, weightDesc: 5 }
  ],

  // Bonificación por ubicación local
  geoBonusCaracasVe: 25,

  // Permitir u omitir vacantes presenciales en Venezuela
  allowPresencialVenezuela: true,

  // Filtro estricto de país: descartar ofertas con exclusividad legal/geográfica a otros países
  strictCountryFilter: true,

  // Umbral mínimo de score para ser considerada oferta apta
  minScoreThreshold: 15,

  // Palabras clave de exclusión estricta internacional
  excludeKeywords: [
    'us only',
    'usa only',
    'citizens only',
    'security clearance',
    'uk only',
    'eu only',
    'residency required'
  ]
};
