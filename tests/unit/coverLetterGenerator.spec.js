import { describe, it, expect } from 'vitest';
import { 
  generateCoverLetter, 
  generateInterestReason, 
  sanitizeCompanyName 
} from '../../src/services/coverLetterGenerator.js';

describe('Servicio: coverLetterGenerator Presets de Longitud', () => {
  const job = {
    title: 'Desarrollador Web Full Stack',
    company: 'PoderJudicialVirtual.com',
    language: 'es',
    matchedSkills: ['python', 'vue']
  };

  it('el preset "micro" para la pregunta de screening debe medir menos de 200 caracteres', () => {
    const reason = generateInterestReason(job, null, 'micro');
    expect(reason.length).toBeLessThanOrEqual(200);
    expect(reason).toContain('PoderJudicialVirtual.com');
  });

  it('el preset "short" debe medir menos de 300 caracteres', () => {
    const reason = generateInterestReason(job, null, 'short');
    expect(reason.length).toBeLessThanOrEqual(300);
    expect(reason).toContain('PoderJudicialVirtual.com');
  });

  it('la carta getonbrd debe estar calibrada de forma segura', () => {
    const letter = generateCoverLetter(job, 'getonbrd');
    expect(letter.length).toBeGreaterThanOrEqual(300);
    expect(letter.length).toBeLessThanOrEqual(1000);
  });
});
