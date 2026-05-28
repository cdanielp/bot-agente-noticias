// skills-loader.ts — Carga las skills desde el sistema de archivos
// Al arrancar el bot, escanea la carpeta /skills/, lee cada SKILL.md,
// parsea el frontmatter YAML y guarda todo en un Map en memoria.

import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

// Estructura de datos de una skill
export interface Skill {
  name: string;        // Identificador único (viene del frontmatter o del nombre de carpeta)
  description: string; // Descripción corta para mostrar en /skills
  body: string;        // El cuerpo del SKILL.md — se usa como system prompt del LLM
}

// Carga y devuelve todas las skills disponibles.
// El Map usa el nombre de la skill como clave.
export function loadSkills(): Map<string, Skill> {
  const skills = new Map<string, Skill>();

  // __dirname apunta a src/, entonces subimos un nivel para llegar a la raíz del proyecto
  const skillsDir = path.join(__dirname, '..', 'skills');

  if (!fs.existsSync(skillsDir)) {
    console.warn(`⚠️  Carpeta /skills/ no encontrada en: ${skillsDir}`);
    return skills;
  }

  // Leemos el contenido de /skills/ buscando subcarpetas
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true });

  for (const entry of entries) {
    // Solo procesamos carpetas (cada skill vive en su propia carpeta)
    if (!entry.isDirectory()) continue;

    const skillFilePath = path.join(skillsDir, entry.name, 'SKILL.md');

    if (!fs.existsSync(skillFilePath)) {
      console.warn(`⚠️  No se encontró SKILL.md en: skills/${entry.name}/`);
      continue;
    }

    try {
      const raw = fs.readFileSync(skillFilePath, 'utf-8');

      // gray-matter separa el frontmatter YAML del cuerpo del archivo
      // data = el objeto con los campos del frontmatter
      // content = el texto markdown después del frontmatter
      const { data, content } = matter(raw);

      const skill: Skill = {
        name: (data.name as string) ?? entry.name,
        description: (data.description as string) ?? '(sin descripción)',
        body: content.trim(),
      };

      skills.set(skill.name, skill);
      console.log(`  ✅ Skill cargada: "${skill.name}"`);
    } catch (err) {
      console.error(`  ❌ Error al cargar skill "${entry.name}":`, err);
    }
  }

  return skills;
}
