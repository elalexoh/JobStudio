import { describe, it, expect } from 'vitest';
import { evaluateJobOffer } from '../../src/services/scoringEngine.js';

describe('Servicio: scoringEngine', () => {
  it('debe admitir y calcular alta afinidad para vacante remota de Python y Vue', () => {
    const raw = {
      title: 'Senior Full Stack Developer (Python & Vue.js)',
      description: 'Construcción de microservicios con Django y Vue 3. Remoto internacional.',
      location: 'Remote (Worldwide)',
      tags: ['python', 'vuejs', 'django'],
      isRemote: true
    };

    const result = evaluateJobOffer(raw);
    expect(result).not.toBeNull();
    expect(result.score).toBeGreaterThanOrEqual(60);
    expect(result.matchPercentage).toBeGreaterThanOrEqual(85);
    expect(result.matchedSkills).toContain('python');
    expect(result.matchedSkills).toContain('vue');
  });

  it('debe descartar ofertas con exclusión estricta de ciudadanía ("US Only")', () => {
    const raw = {
      title: 'Python Backend Engineer',
      description: 'Great compensation and remote flexibility.',
      location: 'Remote - US Only',
      tags: ['python'],
      isRemote: true
    };

    const result = evaluateJobOffer(raw);
    expect(result).toBeNull();
  });

  it('debe admitir vacante presencial en Caracas y otorgar bonus geográfico', () => {
    const raw = {
      title: 'Desarrollador PHP Laravel',
      description: 'Mantenimiento de sistemas corporativos presencial en sede Caracas.',
      location: 'Caracas, Venezuela',
      tags: ['php', 'laravel'],
      isRemote: false
    };

    const result = evaluateJobOffer(raw);
    expect(result).not.toBeNull();
    expect(result.isVenezuela).toBe(true);
    expect(result.matchedSkills).toContain('📍 Caracas / VE');
  });

  it('debe descartar vacante presencial en el exterior', () => {
    const raw = {
      title: 'Angular Frontend Specialist',
      description: 'On-site position in Berlin headquarters.',
      location: 'Berlin, Germany',
      tags: ['angular'],
      isRemote: false
    };

    const result = evaluateJobOffer(raw);
    expect(result).toBeNull();
  });

  it('debe descartar vacante presencial en Venezuela si allowPresencialVenezuela es false', () => {
    const raw = {
      title: 'Desarrollador PHP Laravel',
      description: 'Mantenimiento en sede física.',
      location: 'Caracas, Venezuela',
      tags: ['php', 'laravel'],
      isRemote: false
    };

    const result = evaluateJobOffer(raw, { allowPresencialVenezuela: false });
    expect(result).toBeNull();
  });

  it('debe descartar ofertas con restricción exclusiva a otro país en Get on Board (ej. solo Chile)', () => {
    const raw = {
      title: 'Desarrollador Full Stack Python',
      description: 'Trabajo con Django y Vue.',
      location: 'Santiago, Chile',
      countries: ['Chile'],
      isRemote: true
    };

    // Con strictCountryFilter por defecto (true) y candidato en Venezuela
    const result = evaluateJobOffer(raw);
    expect(result).toBeNull();
  });

  it('debe admitir ofertas con countries: ["Remote"] o que incluyan Venezuela', () => {
    const rawGlobal = {
      title: 'Desarrollador Python Vue',
      description: 'Remoto abierto.',
      location: 'Remote',
      countries: ['Remote'],
      isRemote: true
    };

    const rawVe = {
      title: 'Desarrollador Python Vue',
      description: 'Remoto LATAM.',
      location: 'Remoto',
      countries: ['Venezuela', 'Colombia'],
      isRemote: true
    };

    expect(evaluateJobOffer(rawGlobal)).not.toBeNull();
    expect(evaluateJobOffer(rawVe)).not.toBeNull();
  });
});
