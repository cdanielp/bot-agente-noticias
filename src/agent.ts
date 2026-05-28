// agent.ts — Lógica de negocio del comando /brief
// Orquesta el flujo completo: validar URL → obtener artículo → llamar al LLM.
// El bot.ts solo se encarga de Telegram; este archivo hace el trabajo real.

import { fetchArticle } from './fetch-article';
import { callLLM } from './llm';
import type { Skill } from './skills-loader';

// Límite de caracteres que mandamos al LLM.
// Los artículos muy largos pueden exceder el límite de tokens del modelo.
const MAX_ARTICLE_CHARS = 8_000;

// Verifica si un string es una URL válida usando el constructor nativo de Node.
function isValidUrl(text: string): boolean {
  try {
    const url = new URL(text);
    // Solo aceptamos http y https (no file://, ftp://, etc.)
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// Si el artículo es muy largo, lo cortamos y avisamos al modelo.
function truncateArticle(text: string): string {
  if (text.length <= MAX_ARTICLE_CHARS) return text;

  return (
    text.slice(0, MAX_ARTICLE_CHARS) +
    '\n\n[... artículo truncado por longitud excesiva ...]'
  );
}

// Función principal del agente.
// Recibe la URL cruda del comando y el mapa de skills cargadas.
// Lanza excepciones con mensajes legibles para el usuario si algo falla.
export async function runBrief(
  url: string,
  skills: Map<string, Skill>
): Promise<string> {
  console.log('[agent] runBrief iniciado. URL recibida:', url);

  // Paso 1: validar que el argumento sea realmente una URL
  if (!isValidUrl(url)) {
    console.log('[agent] URL inválida, lanzando error.');
    throw new Error(
      `"${url}" no es una URL válida.\n` +
        'Ejemplo de uso: <code>/brief https://eluniversal.com.mx/alguna-noticia</code>'
    );
  }
  console.log('[agent] Paso 1 OK: URL válida.');

  // Paso 2: recuperar la skill de análisis político
  const skill = skills.get('political-brief');
  if (!skill) {
    console.log('[agent] Skill "political-brief" no encontrada. Skills disponibles:', [...skills.keys()]);
    throw new Error(
      'La skill "political-brief" no está disponible. ' +
        'Revisa que exista el archivo skills/political-brief/SKILL.md'
    );
  }
  console.log('[agent] Paso 2 OK: skill encontrada:', skill.name);

  // Paso 3: obtener el texto del artículo vía r.jina.ai
  console.log('[agent] Paso 3: iniciando fetch del artículo desde r.jina.ai...');
  const articleText = await fetchArticle(url);
  console.log('[agent] Paso 3 OK: artículo obtenido.', articleText.length, 'chars originales.');
  const truncated = truncateArticle(articleText);
  console.log('[agent] Artículo tras truncar:', truncated.length, 'chars. (MAX_ARTICLE_CHARS =', MAX_ARTICLE_CHARS, ')');

  // Paso 4: llamar al LLM con la skill como system prompt y el artículo como mensaje
  console.log('[agent] Paso 4: enviando a DeepSeek...');
  const analysis = await callLLM(skill.body, truncated);
  console.log('[agent] Paso 4 OK: respuesta de DeepSeek recibida.', analysis.length, 'chars.');

  return analysis;
}

// Función del agente para /oposicion.
// Mismo flujo que runBrief pero usa la skill 'oposicion'.
export async function runOposicion(
  url: string,
  skills: Map<string, Skill>
): Promise<string> {
  console.log('[agent] runOposicion iniciado. URL recibida:', url);

  if (!isValidUrl(url)) {
    console.log('[agent] URL inválida, lanzando error.');
    throw new Error(
      `"${url}" no es una URL válida.\n` +
        'Ejemplo de uso: <code>/oposicion https://eluniversal.com.mx/alguna-noticia</code>'
    );
  }
  console.log('[agent] Paso 1 OK: URL válida.');

  const skill = skills.get('oposicion');
  if (!skill) {
    console.log('[agent] Skill "oposicion" no encontrada. Skills disponibles:', [...skills.keys()]);
    throw new Error(
      'La skill "oposicion" no está disponible. ' +
        'Revisa que exista el archivo skills/oposicion/SKILL.md'
    );
  }
  console.log('[agent] Paso 2 OK: skill encontrada:', skill.name);

  console.log('[agent] Paso 3: iniciando fetch del artículo desde r.jina.ai...');
  const articleText = await fetchArticle(url);
  console.log('[agent] Paso 3 OK: artículo obtenido.', articleText.length, 'chars originales.');
  const truncated = truncateArticle(articleText);
  console.log('[agent] Artículo tras truncar:', truncated.length, 'chars.');

  console.log('[agent] Paso 4: enviando a DeepSeek...');
  const analysis = await callLLM(skill.body, truncated);
  console.log('[agent] Paso 4 OK: respuesta de DeepSeek recibida.', analysis.length, 'chars.');

  return analysis;
}
