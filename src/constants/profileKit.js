// -----------------------------------------------------------------------------
// Kit de Datos de Postulación (Dinámico desde configuración en localStorage)
// -----------------------------------------------------------------------------

export const EMPTY_PROFILE_KIT = {
  fullName: '',
  role: '',
  email: '',
  location: '',
  portfolioUrl: '',
  githubUrl: '',
  linkedinUrl: '',
  formattedBlock: '',
  hasAnyField: false
};

/**
 * Construye el kit de perfil del visitante a partir de la configuración actual.
 * No incluye datos personales por defecto.
 * @param {Record<string, any>} [config]
 */
export function buildProfileKit(config = {}) {
  const fullName = String(config.candidateName || '').trim();
  const role = String(config.candidateRole || '').trim();
  const email = String(config.email || '').trim();
  const location = String(config.location || config.candidateCountry || '').trim();
  const portfolioUrl = String(config.portfolioUrl || '').trim();
  const githubUrl = String(config.githubUrl || '').trim();
  const linkedinUrl = String(config.linkedinUrl || '').trim();

  const lines = [];
  if (fullName) lines.push(`Nombre: ${fullName}`);
  if (role) lines.push(`Rol: ${role}`);
  if (email) lines.push(`Email: ${email}`);
  if (location) lines.push(`Ubicación: ${location}`);
  if (portfolioUrl) lines.push(`Portafolio: ${portfolioUrl}`);
  if (githubUrl) lines.push(`GitHub: ${githubUrl}`);
  if (linkedinUrl) lines.push(`LinkedIn: ${linkedinUrl}`);

  return {
    fullName,
    role,
    email,
    location,
    portfolioUrl,
    githubUrl,
    linkedinUrl,
    formattedBlock: lines.join('\n'),
    hasAnyField: lines.length > 0
  };
}
