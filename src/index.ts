// index.ts — Punto de entrada del bot
// Este es el primer archivo que se ejecuta. Su trabajo es:
// 1. Cargar las variables de entorno desde .env
// 2. Verificar que todas las variables necesarias estén presentes
// 3. Cargar las skills
// 4. Crear el bot y ponerlo en marcha

import 'dotenv/config'; // Carga .env en process.env antes de cualquier otra cosa

import { loadSkills } from './skills-loader';
import { createBot } from './bot';

// Lista de variables de entorno que el bot necesita para funcionar
const REQUIRED_ENV_VARS = [
  'TELEGRAM_BOT_TOKEN',
  'DEEPSEEK_API_KEY',
  'DEEPSEEK_BASE_URL',
  'MODEL',
] as const;

// Verifica que todas las variables obligatorias estén definidas.
// Si alguna falta, muestra cuál es y termina el proceso con un error claro.
function checkEnv(): void {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error('❌ Faltan variables de entorno:', missing.join(', '));
    console.error('   Copia el archivo .env.example a .env y rellena los valores.');
    process.exit(1);
  }
}

async function main(): Promise<void> {
  checkEnv();

  console.log('🚀 Iniciando bot de análisis político...');

  // Cargamos las skills antes de crear el bot para que estén disponibles
  // en el momento en que llegue el primer mensaje
  console.log('📚 Cargando skills...');
  const skills = loadSkills();
  console.log(`   ${skills.size} skill(s) cargada(s)\n`);

  const bot = createBot(skills);

  // Manejo de cierre limpio: cuando el usuario presiona Ctrl+C (SIGINT)
  // o el sistema apaga el proceso (SIGTERM), cerramos el bot correctamente
  process.once('SIGINT', () => {
    console.log('\n👋 Apagando bot (SIGINT)...');
    bot.stop('SIGINT');
  });
  process.once('SIGTERM', () => {
    console.log('\n👋 Apagando bot (SIGTERM)...');
    bot.stop('SIGTERM');
  });

  // bot.launch() abre la conexión con Telegram y empieza a escuchar mensajes
  await bot.launch();
  console.log('✅ Bot en línea. Abre Telegram y prueba /start');
}

// Capturamos cualquier error no manejado para que el mensaje sea legible
main().catch((err: unknown) => {
  console.error('❌ Error fatal al iniciar el bot:', err);
  process.exit(1);
});
