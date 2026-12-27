![SkillDNA](banner.png)

[English](../README.md) · [Türkçe](TR.md) · Deutsch

# Aus einer Korrektur wird ein wiederverwendbarer Skill

Du möchtest neue Spiele mit Three.js bauen. Wenn die Kamera durch eine Wand fährt, kannst du einen Test für enge Ecken ergänzen. Eine einmalige Ausnahme ändert die Vorgabe nicht.

![SkillDNA](workflow.gif)

## Einmal für alle Projekte installieren

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --global
node "$HOME/.skilldna/app/bin/skilldna.mjs" review
```

[Einmal für alle Projekte installieren · CLI](LEARNING.md#one-profile-for-this-computer)

## Skill installieren

Führe den Befehl im Projekt mit Node.js und npm aus.

```sh
npx skills add winzysss/skilldna --skill skilldna
```

Claude Code → `/skilldna` · Codex → `$skilldna`

Der Assistent erstellt aus dem aktuellen Gespräch einen SKILL.md-Entwurf. Prüfe den Geltungsbereich und installiere den Entwurf bei Bedarf selbst.

## Automatische Entwürfe als Option

Verwende dafür im vertrauenswürdigen Projekt stattdessen diesen Befehl mit Node.js 20+.

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --auto
```

Mit `--auto` kann der Assistent nach einer geprüften Korrektur selbst einen Entwurf speichern. Die lokalen Feedbackmuster unterstützen Englisch und Türkisch. Prüfe jeden Entwurf vor der Aktivierung.

Starte den Assistenten neu und prüfe den Hook in Codex mit /hooks. Öffne die lokale Ansicht und bestätige den Entwurf nach der Prüfung. Beispiel für eine Regel.

> Ab jetzt verwende Three.js für neue Spiele.

```sh
node .skilldna/app/bin/skilldna.mjs review
```

Die Erkennung arbeitet mit Wortgruppen in fünf Sprachen. Der Assistent wertet den Kontext aus. Das Modell wird nicht neu trainiert. Entwürfe liegen im Klartext vor. Vermeide persönliche Daten.

[Zwei fiktive Beispiele beitragen](../CONTRIBUTING.md) · [CLI](LEARNING.md) · [MIT](../LICENSE)
