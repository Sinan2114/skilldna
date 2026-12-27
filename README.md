![SkillDNA — Turn corrections into reusable skills](docs/banner.png)

**[English](README.md) · [Türkçe](docs/TR.md) · [简体中文](docs/ZH.md) · [Español](docs/ES.md) · [Deutsch](docs/DE.md) · [Français](docs/FR.md)**

SkillDNA helps Claude Code and Codex turn a decision or a lesson from a mistake into a reusable `SKILL.md`. You review the scope and the exact instruction before it becomes active.

> “Use Three.js whenever we build games.”
>
> “The camera clipped through a wall again. Remember to test corners.”

Keep the engine choice. Add a camera check. Say “use Canvas just this once” and the default stays put.

![Illustrated walkthrough of a Three.js preference and a camera check being approved together](docs/workflow.gif)

## Start with one command

For the **standalone skill**, run this in your project with Node.js and npm available.

```sh
npx skills add winzysss/skilldna --skill skilldna
```

In Claude Code, type `/skilldna`. In Codex, type `$skilldna`. Try “Turn the mistake we just fixed into one check for future work. Show me the trigger and an exception.” Your assistant uses this conversation to draft the file. Standalone mode needs no background hook. You handle installation of the resulting draft.

[Download the standalone ZIP](https://github.com/winzysss/skilldna/releases/latest/download/SkillDNA-skill.zip) · [Read the skill](skills/skilldna/SKILL.md) · [Browse community skills](skills/README.md)

## Want automatic drafts?

Choose this setup **instead of** the standalone install for that project. In a trusted project root with Node 20+ and npm, run

```sh
npx --yes github:winzysss/skilldna#v0.2.0 init
```

This includes the skill. Use `init claude` or `init codex` to select one host. Restart the host, review the hook and trust it if you agree. Codex exposes this through `/hooks`.

1. Tell the agent “Always use Three.js for new games.” An explicit decision qualifies immediately.
2. Run `node .skilldna/app/bin/skilldna.mjs review`. Open the private local address it prints. Edit the draft, then choose **Approve skill**.
3. After a fix, ask `/skilldna` or `$skilldna` to add the lesson to your game workflow. Review the proposed revision. Restore the previous version if you change your mind.

![Local review of a camera check added to a game workflow](docs/studio.png)

## What is automatic?

| Input | What happens |
| --- | --- |
| A supported standing instruction | Local rules draft a skill. |
| The same normalized task in three different sessions | A draft appears on the third occurrence. |
| “This time only…” | The local detector skips the instruction. |
| “The camera clips again. Learn from this.” | A supported feedback cue asks your current assistant to consider a lesson. The assistant may need an explicit skill invocation. |
| A new rule in a recognized topic | Review the proposed change before replacing the old rule. |

The detector matches short phrases in English, Turkish, Spanish, French and German. The assistant interprets context when invoked. SkillDNA does not train a model, evaluate your game or fetch earlier chats. A correction can be ambiguous. Check suggestions before approval.

**Local by default.** The optional hook receives each submitted prompt. Qualifying text and revisions are stored in plain text in your project. The hook makes no model calls of its own. Your assistant still processes its normal conversation. Keep private data out of skills. Installation adds project settings, ignore rules and local files. [Storage, commands and removal](docs/LEARNING.md)

## Give us one example

What should your assistant remember, and what should it let go? [Send two fictional sentences](https://github.com/winzysss/skilldna/issues/new?template=case.yml), [add a test case](CONTRIBUTING.md) or [pick a first issue](https://github.com/winzysss/skilldna/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

[MIT](LICENSE) · [Release notes](https://github.com/winzysss/skilldna/releases) · [Tests](https://github.com/winzysss/skilldna/actions) · [Claude Code hooks](https://code.claude.com/docs/en/hooks) · [Codex hooks](https://developers.openai.com/codex/hooks/)
