// -----------------------------------------------------------------------------
// Dataset Bilingüe de Contingencia / Modo Offline - Job Matcher Studio
// -----------------------------------------------------------------------------

export function getDefaultDataset() {
  return [
    {
      id: 'demo_es_1',
      title: 'Desarrollador Full Stack Python y Vue.js',
      company: 'OmniCloud LATAM',
      url: 'https://www.getonbrd.com/jobs/programming/python-developer-latam',
      location: 'Remoto (Venezuela / LATAM)',
      isRemote: true,
      salary: '$2,800 - $4,200 USD',
      tags: ['python', 'vuejs', 'django', 'typescript', 'postgresql'],
      description: 'Buscamos un Desarrollador Full Stack con amplia experiencia en Python (Django o Flask) y Vue.js / Nuxt para integrarse a nuestro equipo ágil. Posición 100% remota orientada a talento en Venezuela y Latinoamérica.',
      source: 'Get on Board',
      language: 'es',
      date: new Date().toISOString()
    },
    {
      id: 'demo_es_2',
      title: 'Ingeniero Web PHP Laravel (Caracas)',
      company: 'Corporación Fintech Caracas',
      url: 'https://www.getonbrd.com/jobs/programming/laravel-caracas',
      location: 'Caracas, Venezuela (Presencial)',
      isRemote: false,
      salary: '$1,500 - $2,200 USD',
      tags: ['php', 'laravel', 'mysql', 'rest api', 'git'],
      description: 'Oportunidad presencial en nuestra sede principal de Las Mercedes, Caracas. Buscamos desarrollador backend con dominio sólido de Laravel y arquitectura de APIs REST.',
      source: 'Get on Board',
      language: 'es',
      date: new Date().toISOString()
    },
    {
      id: 'demo_en_1',
      title: 'Senior Frontend Engineer (Vue 3 & TypeScript)',
      company: 'Global Cloud Systems',
      url: 'https://remoteok.com/remote-jobs/senior-frontend-vue',
      location: 'Remote (Worldwide)',
      isRemote: true,
      salary: '$70,000 - $90,000 USD',
      tags: ['vue', 'typescript', 'scss', 'pinia', 'vite'],
      description: 'We are seeking an experienced Frontend Developer specialized in Vue 3, Pinia, modern SCSS styling, and TypeScript to architect next-generation analytics dashboards.',
      source: 'RemoteOK',
      language: 'en',
      date: new Date().toISOString()
    },
    {
      id: 'demo_en_2',
      title: 'Full Stack Python & Angular Developer',
      company: 'Nordic Velocity Labs',
      url: 'https://www.arbeitnow.com/view/python-angular-engineer',
      location: 'Remote',
      isRemote: true,
      salary: '$65,000 - $85,000 USD',
      tags: ['python', 'angular', 'fastapi', 'rest api', 'docker'],
      description: 'Join our international distributed engineering team building scalable REST APIs in Python/FastAPI alongside dynamic client applications in Angular.',
      source: 'Arbeitnow',
      language: 'en',
      date: new Date().toISOString()
    }
  ];
}
