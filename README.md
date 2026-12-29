![SkillDNA — Turn corrections into reusable skills](docs/banner.png)

[**Setup guide**](https://winzysss.github.io/skilldna/guide.html) · [Listed in Agent Skills Navigator](https://github.com/MertGedik35/agent-skills-navigator/blob/main/docs/categories/agents.md) · [Latest release](https://github.com/winzysss/skilldna/releases/latest) · [First contributions](https://github.com/winzysss/skilldna/issues?q=is%3Aopen+label%3A%22good+first+issue%22)

**[English](README.md) · [Türkçe](docs/TR.md) · [简体中文](docs/ZH.md) · [Español](docs/ES.md) · [Deutsch](docs/DE.md) · [Français](docs/FR.md)**

**SkillDNA** turns corrections into reusable skills for **Claude Code** and **Codex**. Install once and reuse approved preferences across projects. Cursor can capture local drafts and Copilot can read approved skills. You can read, edit and undo each rule.

> “Use Three.js whenever we build games.”
>
> “The camera went through the wall again.”

Keep the engine choice. Add a camera check. Say “use Canvas just this once” and the default stays put.

| How do you want to start? | What you get |
| --- | --- |
| [Automatic drafts](#install-once-for-all-projects) | Capture recurring instructions and review them locally before activation. |
| [Standalone skill](#use-skilldna-without-hooks) | Ask for a single `SKILL.md` draft inside your existing conversation. |

![Illustrated walkthrough of a Three.js preference and a camera check being approved together](docs/workflow.gif)

**New in v0.5** · Two sessions, one lesson. If you say “The contact form submits twice” and later “Form iki kez gönderiliyor”, the local matcher can propose a single double-submit test. Review the check before it reaches your assistants. [How matching works](docs/LEARNING.md#learning-from-a-correction)

## Install once for all projects

With Node.js 20+ and npm, run this once on your computer.

```sh
npx --yes github:winzysss/skilldna#v0.5.0 setup
```

1. Restart Claude Code or Codex and review the new hook. In Codex use `/hooks`.
2. In one project, say “Always use Three.js for new games.” Then try “The camera went through the wall again.” The draft includes both the engine choice and a camera check.
3. Run the command below when convenient. Open the local review link, remove any project-specific details and choose **Approve for all projects**.

```sh
node "$HOME/.skilldna/app/bin/skilldna.mjs" review
```

You can also run the same npx command with `studio` in place of `setup` to review the global queue.

Now start a game in another project. Both assistants can discover the approved skill. A one-off request for Canvas still wins. No setup is needed in that folder.

**Library** offers five editable examples, including form retries, narrow layouts and regression tests. Choose one to queue a local draft. **Active** flags older rules for review after 90 days. A possible conflict with an existing tool choice shows both versions together. Nothing expires automatically.

**Scope and privacy.** The global hook receives prompts across local projects. It can save qualifying text in plain text in your home folder and ask your current assistant to draft a lesson after a verified fix. This may use additional context and tool calls. Review is required before activation. [Bring in older skills, change scope or disconnect](docs/LEARNING.md#one-profile-for-this-computer).

<details>
<summary>Other setups</summary>

On a fresh profile, replace `setup` with `setup claude`, `setup codex`, `setup cursor` or `setup copilot` to choose one. **setup all** adds all four. Rerunning setup upgrades the installed runtime, keeps prior targets and adds any newly selected ones. [Host details](docs/LEARNING.md#host-support). For project-only capture run `npx --yes github:winzysss/skilldna#v0.5.0 init --auto` in a trusted project. Omit `--auto` for basic detection.

</details>

## Use SkillDNA without hooks

```sh
npx skills add winzysss/skilldna --skill skilldna
```

In Claude Code, type `/skilldna`. In Codex, type `$skilldna`. After a fix, try the following request.

> Turn the bug we just fixed into a check I can run next time. Show one case where the check applies and one where I should skip it.

Review the generated file and install it manually. This mode does not monitor prompts.

[Standalone ZIP](https://github.com/winzysss/skilldna/releases/latest/download/SkillDNA-skill.zip) · [Read the skill](skills/skilldna/SKILL.md) · [Community skills](skills/README.md)

## Review and undo

With automatic drafts enabled, open **Drafts** to review a change. Under **Active**, use **Restore previous** or **Retire skill** to undo it. [Troubleshooting and removal](https://winzysss.github.io/skilldna/guide.html#scope).

![Local review of a camera check added to a game workflow](docs/studio.png)

## What is automatic?

| Input | What happens |
| --- | --- |
| A supported standing instruction | Local rules draft a skill. |
| The same normalized task in three different sessions | A draft appears on the third occurrence. |
| “This time only…” | The local detector skips the instruction. |
| “The camera shakes too much.” then “The camera is too shaky.” | With automatic drafts, two distinct sessions produce one smooth-camera draft. |
| “I prefer short answers.” | With automatic drafts, a matching preference creates a draft immediately. |
| A new rule in a recognized topic | Review the proposed change before replacing the old rule. |

The basic detector covers five languages. A small English/Turkish classifier recognizes similar descriptions of camera, response length, form, layout and test problems. For other corrections, Claude Code or Codex can group paraphrases by meaning or draft a check after verifying a fix. The assistant can miss a lesson or choose the wrong label. SkillDNA does not train a model, evaluate your game or fetch earlier chats. Check suggestions before approval.

**Local by default.** The optional hook receives each submitted prompt. Qualifying text and revisions are stored in plain text in the selected profile or project. The hook makes no model calls of its own. Your assistant still processes its normal conversation. Keep private data out of skills. The installer adds host settings and local files. [Storage, commands and removal](docs/LEARNING.md)

## Give us one example

If SkillDNA saved you a repeated explanation, **star this repository** to find it again. If something went wrong, [report the steps to reproduce it](https://github.com/winzysss/skilldna/issues/new?template=bug.yml).

What should your assistant remember, and what should it let go? [Send two fictional sentences](https://github.com/winzysss/skilldna/issues/new?template=case.yml), [add a test case](CONTRIBUTING.md) or [pick a first issue](https://github.com/winzysss/skilldna/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

[MIT](LICENSE) · [Release notes](https://github.com/winzysss/skilldna/releases) · [Tests](https://github.com/winzysss/skilldna/actions) · [Claude Code hooks](https://code.claude.com/docs/en/hooks) · [Codex hooks](https://developers.openai.com/codex/hooks/)
