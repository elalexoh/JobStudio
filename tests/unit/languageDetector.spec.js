import { describe, it, expect } from 'vitest';
import { detectLanguage } from '../../src/services/languageDetector.js';

describe('Servicio: languageDetector', () => {
  it('debe detectar correctamente textos redactados en español', () => {
    const textEs = 'Buscamos desarrollador Full Stack con experiencia en Python y Django. Trabajo remoto con excelentes beneficios.';
    expect(detectLanguage(textEs)).toBe('es');
  });

  it('debe detectar correctamente textos redactados en inglés', () => {
    const textEn = 'We are looking for a Senior Software Engineer with deep experience in Python and AWS. Remote worldwide.';
    expect(detectLanguage(textEn)).toBe('en');
  });

  it('debe clasificar como "en" ante textos vacíos o inválidos', () => {
    expect(detectLanguage('')).toBe('en');
    expect(detectLanguage(null)).toBe('en');
  });
});
