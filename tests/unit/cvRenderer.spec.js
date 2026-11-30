import { describe, it, expect } from 'vitest';
import { renderAtsCvHtml } from '../../server/cv/templateRenderer.js';
import masterCv from '../../data/master_cv.json';
import gemmaFixtures from '../fixtures/gemma_responses.json';

describe('renderAtsCvHtml (Compilador de CV ATS-Friendly)', () => {
  it('renderiza HTML de 1 sola columna con datos reales de master_cv.json y adaptación de Gemma', () => {
    const html = renderAtsCvHtml(masterCv, gemmaFixtures.valid.cv_adaptation);

    expect(html).toContain('Frederick Gonzalez');
    expect(html).toContain('Senior Full Stack Engineer (Angular &amp; Python)');
    expect(html).toContain('Orixzone');
    expect(html).toContain('Turpial Development');
    expect(html).toContain('Jirehpro');
    expect(html).toContain('UNEXCA');
    expect(html).toContain('B1 Intermediate');
    expect(html).not.toContain('<table');
  });

  it('localiza encabezados y etiquetas al español cuando language es es', () => {
    const htmlEs = renderAtsCvHtml(masterCv, gemmaFixtures.valid.cv_adaptation, 'es');
    expect(htmlEs).toContain('Resumen Profesional');
    expect(htmlEs).toContain('Habilidades Técnicas');
    expect(htmlEs).toContain('Experiencia Profesional');
    expect(htmlEs).toContain('Educación e Idiomas');
    expect(htmlEs).toContain('Actualidad');
  });
});
