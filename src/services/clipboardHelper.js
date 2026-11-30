// -----------------------------------------------------------------------------
// Helper de Copiado Seguro al Portapapeles (Resiliente a Permisos de Navegador)
// -----------------------------------------------------------------------------

export async function copyToClipboard(text) {
  if (!text) return false;

  // 1. Intentar con API moderna navigator.clipboard
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.warn('navigator.clipboard.writeText falló. Intentando fallback...', err);
    }
  }

  // 2. Fallback robusto con textarea temporal
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    // Evitar scroll o zooms en móviles y garantizar selección en Windows/WebKit
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    textArea.style.opacity = '0.01';
    textArea.setAttribute('readonly', '');

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.error('Error crítico al copiar:', err);
    return false;
  }
}
