// -----------------------------------------------------------------------------
// Detección Heurística de Idioma (ES / EN) - Job Matcher Studio
// -----------------------------------------------------------------------------

const SPANISH_KEYWORDS = [
  'requisitos', 'experiencia', 'empresa', 'vacante', 'desarrollo', 'desarrollador',
  'desarrolladora', 'ingeniero', 'ingeniera', 'remoto', 'habilidades', 'beneficios',
  'conocimientos', 'funciones', 'trabajo', 'oferta', 'postular', 'solicitamos',
  'años de experiencia', 'responsabilidades', 'modalidad', 'sueldo', 'salario',
  'latinoamérica', 'venezuela', 'caracas', 'contrato', 'tecnologías', 'jornada',
  'equipo', 'proyectos', 'horario', 'inglés', 'español'
];

/**
 * Detecta si el texto está predominantemente en español ('es') o inglés ('en').
 * @param {string} text - Título, descripción o tags combinados.
 * @returns {'es' | 'en'}
 */
export function detectLanguage(text = '') {
  if (!text || typeof text !== 'string') return 'en';

  const normalized = text.toLowerCase();

  // Conteo de coincidencias de palabras clave en español
  let matches = 0;
  for (const word of SPANISH_KEYWORDS) {
    // Coincidencia con límites de palabra para evitar falsos positivos
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(normalized)) {
      matches++;
    }
  }

  // Si tiene 2 o más palabras clave características en español, se cataloga como 'es'
  return matches >= 2 ? 'es' : 'en';
}
