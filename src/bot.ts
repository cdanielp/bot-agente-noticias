// bot.ts — Configuración del bot de Telegram
// Crea la instancia de Telegraf y registra todos los comandos.
// La lógica de análisis está en agent.ts — aquí solo manejamos Telegram.

import { Telegraf } from 'telegraf';
import type { Skill } from './skills-loader';
import { runBrief, runOposicion } from './agent';

// Crea el bot con todas sus funcionalidades y lo devuelve listo para usar.
// Recibe el mapa de skills para que los comandos puedan usarlas.
export function createBot(skills: Map<string, Skill>): Telegraf {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error('TELEGRAM_BOT_TOKEN no está definido en .env');
  }

  const bot = new Telegraf(token);

  // ------------------------------------------------------------------ /start
  bot.start(async (ctx) => {
    await ctx.replyWithHTML(
      `👋 <b>Hola, soy tu Agente de Análisis Político</b>\n\n` +
        `Analizo noticias políticas mexicanas y te genero un brief estructurado ` +
        `con actores, hechos verificables, sesgos e implicaciones locales.\n\n` +
        `<b>Comandos disponibles:</b>\n` +
        `/brief &lt;url&gt; — Analiza una noticia\n` +
        `/oposicion &lt;url&gt; — Análisis desde la perspectiva opositora (PAN/PRI/MC)\n` +
        `/skills — Ver los tipos de análisis disponibles\n` +
        `/help — Ver esta ayuda\n\n` +
        `<i>Ejemplo:\n/brief https://eluniversal.com.mx/alguna-noticia</i>`
    );
  });

  // ------------------------------------------------------------------ /help
  bot.help(async (ctx) => {
    await ctx.replyWithHTML(
      `<b>📖 Ayuda</b>\n\n` +
        `<b>/start</b> — Mensaje de bienvenida\n` +
        `<b>/help</b> — Muestra esta ayuda\n` +
        `<b>/skills</b> — Lista los análisis disponibles\n` +
        `<b>/brief &lt;url&gt;</b> — Analiza la noticia en esa URL\n` +
        `<b>/oposicion &lt;url&gt;</b> — Análisis desde la perspectiva de PAN/PRI/MC\n\n` +
        `El bot obtiene el artículo, lo envía a DeepSeek con instrucciones ` +
        `especializadas y te devuelve un brief estructurado.`
    );
  });

  // ------------------------------------------------------------------ /skills
  bot.command('skills', async (ctx) => {
    if (skills.size === 0) {
      await ctx.reply(
        '⚠️ No hay skills cargadas. Revisa que exista la carpeta /skills/.'
      );
      return;
    }

    let text = '<b>🧠 Skills disponibles:</b>\n\n';
    for (const skill of skills.values()) {
      text += `<b>${skill.name}</b>\n<i>${skill.description}</i>\n\n`;
    }

    await ctx.replyWithHTML(text.trim());
  });

  // ------------------------------------------------------------------ /brief
  bot.command('brief', async (ctx) => {
    // ctx.message.text contiene el mensaje completo, ej: "/brief https://..."
    // slice(1) elimina el primer elemento ("/brief") y tomamos el siguiente
    const parts = ctx.message.text.trim().split(/\s+/);
    const url = parts[1];

    console.log('[bot] /brief recibido. Texto completo:', ctx.message.text.trim());

    if (!url) {
      console.log('[bot] /brief sin URL, abortando.');
      await ctx.replyWithHTML(
        '⚠️ Debes incluir la URL de la noticia.\n\n' +
          '<i>Ejemplo:\n/brief https://eluniversal.com.mx/alguna-noticia</i>'
      );
      return;
    }

    console.log('[bot] URL extraída:', url);

    // Enviamos un mensaje de espera para que el usuario sepa que estamos trabajando
    // El LLM puede tardar entre 5 y 20 segundos
    const loadingMsg = await ctx.reply('⏳ Obteniendo y analizando el artículo...');

    console.log('[bot] Mensaje de espera enviado. Llamando a runBrief...');

    try {
      const result = await runBrief(url, skills);

      console.log('[bot] runBrief completado. Longitud del resultado:', result.length, 'chars. Enviando a Telegram...');

      // Intentamos borrar el mensaje de espera (falla silenciosamente si no hay permisos)
      await ctx.telegram
        .deleteMessage(ctx.chat.id, loadingMsg.message_id)
        .catch(() => undefined);

      // Enviamos el análisis como texto plano para evitar problemas de formato HTML
      // con caracteres especiales que pueda generar el LLM (<, >, &, etc.)
      await ctx.reply(result);
      console.log('[bot] Resultado enviado al usuario.');
    } catch (err) {
      console.error('[bot] Error en runBrief:', err);
      await ctx.telegram
        .deleteMessage(ctx.chat.id, loadingMsg.message_id)
        .catch(() => undefined);

      const errorText =
        err instanceof Error ? err.message : 'Error desconocido';
      await ctx.replyWithHTML(`❌ <b>Error:</b> ${errorText}`);
    }
  });

  // --------------------------------------------------------------- /oposicion
  bot.command('oposicion', async (ctx) => {
    const parts = ctx.message.text.trim().split(/\s+/);
    const url = parts[1];

    console.log('[bot] /oposicion recibido. Texto completo:', ctx.message.text.trim());

    if (!url) {
      console.log('[bot] /oposicion sin URL, abortando.');
      await ctx.replyWithHTML(
        '⚠️ Debes incluir la URL de la noticia.\n\n' +
          '<i>Ejemplo:\n/oposicion https://eluniversal.com.mx/alguna-noticia</i>'
      );
      return;
    }

    console.log('[bot] URL extraída:', url);

    const loadingMsg = await ctx.reply('⏳ Analizando la noticia desde la perspectiva opositora...');

    console.log('[bot] Mensaje de espera enviado. Llamando a runOposicion...');

    try {
      const result = await runOposicion(url, skills);

      console.log('[bot] runOposicion completado. Longitud del resultado:', result.length, 'chars. Enviando a Telegram...');

      await ctx.telegram
        .deleteMessage(ctx.chat.id, loadingMsg.message_id)
        .catch(() => undefined);

      await ctx.reply(result);
      console.log('[bot] Resultado enviado al usuario.');
    } catch (err) {
      console.error('[bot] Error en runOposicion:', err);
      await ctx.telegram
        .deleteMessage(ctx.chat.id, loadingMsg.message_id)
        .catch(() => undefined);

      const errorText =
        err instanceof Error ? err.message : 'Error desconocido';
      await ctx.replyWithHTML(`❌ <b>Error:</b> ${errorText}`);
    }
  });

  return bot;
}
