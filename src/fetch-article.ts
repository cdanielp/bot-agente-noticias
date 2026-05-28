// fetch-article.ts — Obtiene el texto de un artículo web
// Usa el servicio gratuito r.jina.ai que recibe una URL y devuelve
// el contenido de la página convertido a markdown limpio,
// sin anuncios, menús ni ruido visual.

// Mínimo de caracteres que consideramos un artículo válido
const MIN_ARTICLE_LENGTH = 200;

export async function fetchArticle(url: string): Promise<string> {
  // r.jina.ai/<url> devuelve el contenido de esa URL en markdown
  const jinaUrl = `https://r.jina.ai/${url}`;

  console.log('[fetch-article] Iniciando fetch a:', jinaUrl);

  // fetch es nativo en Node 22 — no necesitamos axios ni node-fetch
  let response: Response;
  try {
    response = await fetch(jinaUrl, {
      headers: {
        // Pedimos texto plano/markdown (Jina lo respeta)
        Accept: 'text/plain',
      },
      // Timeout de 60 segundos — r.jina.ai puede tardar con artículos pesados
      signal: AbortSignal.timeout(60_000),
    });
  } catch (err) {
    // AbortSignal.timeout() lanza un DOMException con name === 'TimeoutError'
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      console.error('[fetch-article] Timeout de r.jina.ai (60 s) alcanzado.');
      throw new Error('Timeout en r.jina.ai (60 s): el servidor tardó demasiado en responder.');
    }
    throw err;
  }

  console.log('[fetch-article] Respuesta recibida de r.jina.ai. Status:', response.status);

  if (!response.ok) {
    throw new Error(
      `No se pudo obtener el artículo (${response.status} ${response.statusText}). ` +
        'Verifica que la URL sea pública y accesible.'
    );
  }

  const text = await response.text();
  console.log('[fetch-article] Texto extraído:', text.length, 'chars.');

  if (text.trim().length < MIN_ARTICLE_LENGTH) {
    throw new Error(
      'El artículo parece estar vacío o detrás de un muro de pago (paywall).'
    );
  }

  return text;
}
