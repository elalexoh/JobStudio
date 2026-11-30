// -----------------------------------------------------------------------------
// Mecanismo de Fallback para llamadas de Red / Proxy Local Vite / CORS
// -----------------------------------------------------------------------------

export async function fetchWithFallback(url, localProxyPath = null) {
  // 1. Si existe proxy local de Vite (desarrollo local sin CORS), intentarlo primero
  if (localProxyPath) {
    try {
      const localRes = await fetch(localProxyPath, { headers: { Accept: 'application/json' } });
      if (localRes.ok) {
        return await localRes.json();
      }
    } catch (e) {
      // Continuar al intento directo si no estamos en entorno con proxy local
    }
  }

  // 2. Intento directo
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      return await res.json();
    }
  } catch (directErr) {
    // Si falla por CORS en navegador, procedemos al fallback externo
  }

  // 3. Fallback vía AllOrigins
  try {
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
    const res = await fetch(proxyUrl);
    if (res.ok) {
      return await res.json();
    }
  } catch (proxyErr) {}

  // 4. Fallback vía CorsProxy.io
  try {
    const proxyUrl2 = `https://corsproxy.io/?${encodeURIComponent(url)}`;
    const res = await fetch(proxyUrl2);
    if (res.ok) {
      return await res.json();
    }
  } catch (proxyErr2) {}

  return null;
}
