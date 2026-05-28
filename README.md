# Bot Agente de Noticias Políticas

Bot de Telegram que analiza noticias políticas mexicanas con IA y genera briefs estructurados con actores, implicaciones y sesgos detectados.

---

## Requisitos previos

- Node.js 22 o superior → https://nodejs.org
- pnpm → instálalo con: `npm install -g pnpm`
- Una cuenta de Telegram
- Un token de bot de Telegram (ver paso 2)
- Una API key de DeepSeek (ver paso 3)

---

## Instalación paso a paso

### Paso 1 — Clonar el repositorio

```bash
git clone <url-del-repo>
cd bot-agente-noticias
```

### Paso 2 — Obtener el token de Telegram

1. Abre Telegram y busca el usuario **@BotFather**
2. Escríbele `/newbot`
3. Sigue las instrucciones: elige un nombre y un username para tu bot
4. BotFather te dará un token que se ve así: `123456789:ABCdef...`
5. Guárdalo, lo necesitarás en el siguiente paso

### Paso 3 — Obtener la API key de DeepSeek

1. Ve a https://platform.deepseek.com y crea una cuenta
2. En el dashboard, busca "API Keys" y crea una nueva
3. Guárdala, solo se muestra una vez

### Paso 4 — Configurar las variables de entorno

```bash
# Copia el archivo de ejemplo
cp .env.example .env
```

Abre `.env` con cualquier editor de texto y rellena los valores:

```
TELEGRAM_BOT_TOKEN=123456789:ABCdef...   ← el token de BotFather
DEEPSEEK_API_KEY=sk-...                  ← tu API key de DeepSeek
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
MODEL=deepseek-chat
```

> ⚠️ Nunca compartas el archivo `.env` ni lo subas a GitHub.  
> El `.gitignore` ya lo excluye, pero es bueno saberlo.

### Paso 5 — Instalar dependencias

```bash
pnpm install --ignore-scripts
```

El flag `--ignore-scripts` evita que los paquetes instalados ejecuten código automáticamente (medida de seguridad).

### Paso 6 — Correr el bot en modo desarrollo

```bash
pnpm run dev
```

Deberías ver algo así en la terminal:

```
🚀 Iniciando bot de análisis político...
📚 Cargando skills...
  ✅ Skill cargada: "political-brief"
   1 skill(s) cargada(s)

✅ Bot en línea. Abre Telegram y prueba /start
```

### Paso 7 — Probar en Telegram

Busca tu bot en Telegram por el username que elegiste y prueba:

- `/start` → debe responder con el mensaje de bienvenida
- `/skills` → debe listar la skill `political-brief`
- `/brief https://www.eluniversal.com.mx/nacion/` → debe analizar esa página

Para detener el bot: presiona `Ctrl + C` en la terminal.

---

## Scripts disponibles

| Comando | Qué hace |
|---|---|
| `pnpm run dev` | Inicia el bot con recarga automática al guardar cambios |
| `pnpm run build` | Compila TypeScript a JavaScript en la carpeta `dist/` |
| `pnpm start` | Corre el bot compilado (para producción) |

---

## Cómo agregar una nueva skill

1. Crea una carpeta nueva dentro de `skills/`:
   ```
   skills/
   └── nombre-de-tu-skill/
       └── SKILL.md
   ```

2. Escribe el `SKILL.md` con este formato:
   ```markdown
   ---
   name: nombre-de-tu-skill
   description: Una línea que explique qué hace esta skill.
   ---

   Aquí va el system prompt completo para el LLM.
   Puede ser tan largo como necesites.
   ```

3. Reinicia el bot (`Ctrl+C` y `pnpm run dev` de nuevo).

4. Verifica con `/skills` que aparece en la lista.

---

## ¿Por qué pnpm y no npm?

**npm** es el gestor de paquetes que viene con Node por defecto. Funciona bien, pero tiene algunas desventajas para trabajo en equipo:

- Genera un `node_modules` diferente en cada máquina según la versión de npm
- Resuelve versiones de forma no determinista si no tienes un `package-lock.json` actualizado
- Permite que paquetes accedan a dependencias que no declararon explícitamente

**pnpm** resuelve estos problemas:

- Usa un caché global en disco (instala una sola vez aunque tengas 10 proyectos)
- Es estricto con la resolución: solo puedes importar lo que declaraste en `package.json`
- Es notablemente más rápido en proyectos medianos y grandes
- El archivo `pnpm-lock.yaml` garantiza instalaciones idénticas en todas las máquinas

Para este bootcamp, usar pnpm significa que todos instalarán exactamente las mismas versiones sin importar su sistema operativo.

---

## Estructura del proyecto

```
bot-agente-noticias/
├── .env.example        ← Plantilla de variables de entorno
├── .gitignore          ← Excluye .env y node_modules de git
├── .npmrc              ← Seguridad: deshabilita scripts y limita edad de paquetes
├── package.json        ← Dependencias con versiones exactas
├── tsconfig.json       ← Configuración de TypeScript
├── src/
│   ├── index.ts        ← Punto de entrada
│   ├── bot.ts          ← Comandos de Telegram
│   ├── agent.ts        ← Lógica de análisis
│   ├── llm.ts          ← Cliente DeepSeek
│   ├── skills-loader.ts← Carga skills desde disco
│   └── fetch-article.ts← Obtiene artículos con r.jina.ai
└── skills/
    └── political-brief/
        └── SKILL.md    ← System prompt del analista político
```
