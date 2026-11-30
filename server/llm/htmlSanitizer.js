/**
 * Convierte descripciones HTML sucias en texto plano estructurado para el LLM,
 * reduciendo tokens y preservando listas y encabezados.
 */

const ENTITY_MAP = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' '
};

function decodeEntities(str) {
  return str.replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITY_MAP[m] || m);
}

/**
 * @param {string} rawHtml
 * @param {number} maxChars
 * @returns {string}
 */
export function sanitizeJobHtml(rawHtml = '', maxChars = 3500) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  // Decodificar entidades primero por si el HTML viene doblemente escapado (ej. Greenhouse)
  let text = decodeEntities(rawHtml);

  text = text
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/(p|div|h[1-6]|li|tr|section)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  text = decodeEntities(text)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (text.length > maxChars) {
    return `${text.slice(0, maxChars).trim()}...`;
  }
  return text;
}
