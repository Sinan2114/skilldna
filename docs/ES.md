![SkillDNA](banner.png)

[English](../README.md) · [Türkçe](TR.md) · Español

# Convierte una corrección en una habilidad reutilizable

Pide que tus juegos nuevos usen Three.js. Si la cámara atraviesa una pared, añade una comprobación para las esquinas. Una excepción puntual conserva tu preferencia.

![SkillDNA](workflow.gif)

## Instalar una vez para todos los proyectos

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --global
node "$HOME/.skilldna/app/bin/skilldna.mjs" review
```

[Instalar una vez para todos los proyectos · CLI](LEARNING.md#one-profile-for-this-computer)

## Instala la habilidad

Ejecuta este comando en tu proyecto con Node.js y npm.

```sh
npx skills add winzysss/skilldna --skill skilldna
```

Claude Code → `/skilldna` · Codex → `$skilldna`

El asistente interpreta la conversación y redacta un SKILL.md. Revisa el alcance e instala el borrador cuando quieras.

## Borradores automáticos opcionales

Para detectar instrucciones en un proyecto de confianza, usa este comando en lugar del anterior. Requiere Node.js 20+.

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --auto
```

Con `--auto`, el asistente puede guardar un borrador después de verificar una corrección. Los patrones locales de comentarios admiten inglés y turco. Revisa cada borrador antes de activarlo.

Reinicia el asistente y revisa el enlace con /hooks en Codex. Abre la revisión local, comprueba el borrador y apruébalo. Prueba esta instrucción.

> A partir de ahora, usa Three.js para crear juegos.

```sh
node .skilldna/app/bin/skilldna.mjs review
```

El detector local usa frases en cinco idiomas. Tu asistente aporta el contexto. No se entrena el modelo. Los borradores se guardan en texto plano. Evita datos privados.

[Contribuye con dos ejemplos inventados](../CONTRIBUTING.md) · [CLI](LEARNING.md) · [MIT](../LICENSE)
