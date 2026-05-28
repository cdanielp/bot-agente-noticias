# CLAUDE.md — Guía para Claude Code en este repositorio

## Propósito del proyecto

Bot de Telegram para análisis de noticias políticas mexicanas, construido como proyecto de bootcamp para no-programadores. El objetivo pedagógico es que el código sea legible y simple, no que sea el más eficiente. Cada decisión técnica está comentada pensando en alguien que lee código por primera vez.

---

## Stack y razones de seguridad

| Herramienta | Versión | Por qué |
|---|---|---|
| Node.js | 22 | LTS activo, fetch nativo, sin polyfills |
| TypeScript | strict | Detecta errores antes de correr el código |
| pnpm | cualquiera | Instalaciones deterministas, más seguro que npm |
| Telegraf | 4.16.3 | Framework maduro para bots de Telegram |
| OpenAI SDK | 4.78.0 | Compatible con DeepSeek via baseURL |
| gray-matter | 4.0.3 | Parsea frontmatter YAML de los SKILL.md |
| dotenv | 16.4.7 | Carga .env en development |

**Por qué NO axios:** Node 22 tiene `fetch` nativo. Agregar axios es una dependencia innecesaria que amplía la superficie de ataque. Nunca instalar axios en este proyecto.

---

## Reglas duras (no negociables)

1. **No instales dependencias nuevas** sin pedírselo explícitamente al usuario.
2. **No uses axios** bajo ninguna circunstancia. Usa `fetch` nativo.
3. **Versiones exactas en package.json**: sin `^` ni `~`. Si agregas una dependencia, pinea la versión exacta.
4. **No pongas secretos en código**. Toda credencial va en `.env` y se accede via `process.env`.
5. **No uses `any` en TypeScript**. Si el tipo es desconocido, usa `unknown` y haz type narrowing.
6. **No elimines `--ignore-scripts`** del proceso de instalación.
7. **No modifiques `.npmrc`** sin aprobación explícita del usuario.

---

## Mapa del código

```
src/index.ts        — Punto de entrada: carga .env, valida vars, arranca el bot
src/bot.ts          — Define los comandos de Telegram (/start /help /skills /brief)
src/agent.ts        — Orquesta el flujo: validar URL → fetch → LLM → resultado
src/llm.ts          — Cliente OpenAI apuntado a DeepSeek, función callLLM()
src/fetch-article.ts— Obtiene artículos via r.jina.ai con fetch nativo
src/skills-loader.ts— Escanea /skills/, parsea SKILL.md, devuelve Map<string, Skill>
skills/political-brief/SKILL.md — System prompt del analista político
```

**Flujo de datos de `/brief <url>`:**
```
bot.ts (recibe comando)
  → agent.ts (valida URL, coordina)
    → fetch-article.ts (obtiene markdown del artículo)
    → skills-loader (ya cargado en memoria, solo consulta)
    → llm.ts (envía a DeepSeek, recibe análisis)
  → bot.ts (envía respuesta a Telegram)
```

---

## Cómo agregar una skill nueva

1. Crea la carpeta: `skills/<nombre-skill>/`
2. Crea `SKILL.md` con frontmatter y body:
   ```markdown
   ---
   name: nombre-skill
   description: Una línea que explique qué hace.
   ---
   
   Aquí el system prompt completo para el LLM.
   ```
3. El `skills-loader.ts` la cargará automáticamente al reiniciar.
4. Para invocarla desde un comando nuevo en `bot.ts`, usa:
   ```typescript
   const skill = skills.get('nombre-skill');
   ```
5. No es necesario modificar `skills-loader.ts` para agregar skills.

---

## Cómo correr y probar

```bash
# Instalar (solo la primera vez)
pnpm install --ignore-scripts

# Desarrollo con recarga automática
pnpm run dev

# Compilar a JavaScript
pnpm run build

# Correr compilado (producción)
pnpm start

# Verificar vulnerabilidades
pnpm audit
```

**Para probar en Telegram:**
- `/start` → bienvenida
- `/skills` → lista de skills cargadas
- `/brief https://eluniversal.com.mx/alguna-noticia` → análisis completo

---

## Convenciones de código

- **TypeScript strict**: activo. No desactivar ni para "arreglar rápido".
- **No `any`**: usar `unknown` con type guards, o tipos específicos.
- **try/catch en todas las llamadas externas**: fetch, LLM, lectura de archivos.
- **Errores con mensajes legibles**: el usuario de Telegram debe entender qué salió mal.
- **Comentarios solo cuando el porqué no es obvio**: no comentar qué hace el código, sino por qué.
- **Un archivo = una responsabilidad**: no mezclar lógica de Telegram con lógica de LLM.

---

## Lo que Claude Code NO debe hacer en este repo

- **No refactorizar** sin que el usuario lo pida. El código simple es intencional.
- **No agregar abstracciones** (clases, factories, generics complejos) — es un proyecto de bootcamp.
- **No instalar dependencias adicionales** sin aprobación explícita.
- **No cambiar las versiones pinadas** de package.json.
- **No agregar manejo de errores para casos imposibles** — solo en fronteras del sistema (Telegram, DeepSeek, r.jina.ai).
- **No crear archivos de documentación extra** a menos que el usuario los pida.
- **No usar axios, node-fetch, got** ni ningún cliente HTTP alternativo.
- **No quitar los comentarios pedagógicos** — están ahí para los estudiantes del bootcamp.
