// -----------------------------------------------------------------------------
// Detección de Entorno de Ejecución (Modo Público vs. Modo Local)
// -----------------------------------------------------------------------------

/**
 * Indica si el servidor local (Node.js + IA/LLM + Playwright) está habilitado.
 * En despliegues públicos estáticos (Netlify) debe ser false (por defecto).
 * @param {Record<string, any>} [env]
 * @returns {boolean}
 */
export function isLocalServerEnabled(env = import.meta.env) {
  return String(env?.VITE_ENABLE_LOCAL_SERVER || '').toLowerCase() === 'true';
}
