// llm.ts — Cliente de lenguaje (LLM)
// Configura el SDK de OpenAI apuntado a DeepSeek y expone una función
// simple para llamar al modelo con un system prompt y un mensaje de usuario.

import OpenAI from 'openai';

// El SDK de OpenAI acepta cualquier API compatible con su estándar.
// DeepSeek sigue ese estándar, así que solo cambiamos la baseURL.
const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: process.env.DEEPSEEK_BASE_URL,
});

// Llama al modelo y devuelve el texto de respuesta.
// systemPrompt = instrucciones del rol (contenido de la skill)
// userMessage  = el artículo que queremos analizar
export async function callLLM(
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  console.log('[llm] Enviando solicitud a DeepSeek. Modelo:', process.env.MODEL ?? 'deepseek-chat');
  console.log('[llm] Longitud del system prompt:', systemPrompt.length, 'chars. Longitud del artículo:', userMessage.length, 'chars.');

  let response: OpenAI.Chat.Completions.ChatCompletion;
  try {
    response = await client.chat.completions.create(
      {
        model: process.env.MODEL ?? 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        max_tokens: 1500,
        temperature: 0.3, // Más bajo = más consistente y menos "creativo"
      },
      // Timeout de 120 segundos — DeepSeek puede tardar con artículos largos
      { signal: AbortSignal.timeout(120_000) }
    );
  } catch (err) {
    // AbortSignal.timeout() lanza un DOMException con name === 'TimeoutError'
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      console.error('[llm] Timeout de DeepSeek (120 s) alcanzado.');
      throw new Error('Timeout en DeepSeek (120 s): el modelo tardó demasiado en responder.');
    }
    console.error('[llm] Error al llamar a DeepSeek:', err);
    throw err;
  }

  console.log('[llm] Respuesta recibida de DeepSeek. Tokens usados:', response.usage?.total_tokens ?? 'desconocido');

  const content = response.choices[0]?.message?.content;

  if (!content) {
    throw new Error('El modelo devolvió una respuesta vacía');
  }

  return content;
}
