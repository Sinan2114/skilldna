# Community skill library

In SkillDNA Studio, choose **Library** and select a workflow to review. The bundled catalog works offline. The authoring skill is installed separately by setup. Each folder is a standalone skill. Install only the one you need.

| Skill | What it does | An exception |
| --- | --- | --- |
| [skilldna](skilldna/SKILL.md) | Draft a reusable rule from a confirmed correction. | A one-time change. |
| [form-retries](form-retries/SKILL.md) | Catch double submits and missing retry controls. | Live customer transactions. |
| [narrow-layouts](narrow-layouts/SKILL.md) | Check labels and controls on narrow screens. | An intentional horizontal scroller. |
| [regression-check](regression-check/SKILL.md) | Prove a bug fix with a before and after test. | An unverified symptom. |
| [threejs-games](threejs-games/SKILL.md) | Default to Three.js and test the camera in a playable scene. | An existing game using another engine. |
| [weekly-brief](weekly-brief/SKILL.md) | Summarize verified progress, risks and owners. | An unconfirmed date or owner. |

```sh
npx skills add winzysss/skilldna --skill threejs-games
```

Use `-g` for a user-wide installation with your selected agents. Choosing a library skill does not enable prompt hooks. The initial entries are maintained by this project. [Propose a workflow](../CONTRIBUTING.md).
