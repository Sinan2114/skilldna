![SkillDNA](banner.png)

[English](../README.md) · [Türkçe](TR.md) · Français

# Transformez une correction en compétence réutilisable

Vous préférez Three.js pour vos nouveaux jeux. Si la caméra traverse un mur, ajoutez un test de passage dans les angles. Une exception ponctuelle préserve le choix initial.

![SkillDNA](workflow.gif)

## Installer une fois pour tous les projets

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --global
node "$HOME/.skilldna/app/bin/skilldna.mjs" review
```

[Installer une fois pour tous les projets · CLI](LEARNING.md#one-profile-for-this-computer)

## Installer la compétence

Exécutez cette commande dans le projet avec Node.js et npm.

```sh
npx skills add winzysss/skilldna --skill skilldna
```

Claude Code → `/skilldna` · Codex → `$skilldna`

Votre assistant interprète la conversation et propose un fichier SKILL.md. Vérifiez sa portée avant de l’installer vous-même.

## Brouillons automatiques en option

Pour activer la détection dans un projet de confiance, utilisez plutôt cette commande avec Node.js 20+.

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --auto
```

Avec `--auto`, l’assistant peut enregistrer un brouillon après avoir vérifié une correction. Les modèles locaux de retour utilisateur couvrent l’anglais et le turc. Relisez chaque brouillon avant de l’activer.

Redémarrez votre assistant. Dans Codex, vérifiez le branchement avec /hooks. Ouvrez le panneau local pour examiner et approuver le brouillon. Essayez cette consigne.

> Désormais, utilise Three.js pour les nouveaux jeux.

```sh
node .skilldna/app/bin/skilldna.mjs review
```

Le détecteur reconnaît des expressions dans cinq langues. Votre assistant interprète le contexte. Le modèle ne se réentraîne pas. Les brouillons sont conservés en clair. Évitez les données privées.

[Proposer deux exemples fictifs](../CONTRIBUTING.md) · [CLI](LEARNING.md) · [MIT](../LICENSE)
