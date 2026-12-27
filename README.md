# SkillDNA

**Tell your agent once. Review what it learned.** SkillDNA turns a standing instruction or a task repeated across sessions into a project-local `SKILL.md` for Claude Code and Codex.

[Download the interactive demo](https://github.com/winzysss/skilldna/releases/latest/download/SkillDNA-demo.html) · [Türkçe](docs/TR.md) · [Add a case without writing code](CONTRIBUTING.md) · [How decisions work](docs/LEARNING.md)

> “From now on, compare three existing tools before recommending a project idea.”

That creates a draft immediately. Change the opening to “Just this once” and SkillDNA skips it. Review the source, narrow the trigger, edit the steps, and approve. A later change in the same topic is proposed as a revision. You can restore the previous version.

![SkillDNA Studio with four sample drafts and an editable project research procedure](docs/studio.png)

## Start in a project

Requires Node.js 20+ and npm. In a trusted project folder run one command.

```sh
npx --yes github:winzysss/skilldna#v0.1.0 init
```

Use `init claude` or `init codex` instead for a single host. Restart the host and review the hook. In Codex, open `/hooks` and trust it if you agree. Local host policies can prevent hooks from running.

1. Give your agent a standing instruction, for example “Always include reproduction steps in a code review.”
2. Run `node .skilldna/app/bin/skilldna.mjs review` and open the local URL it prints.
3. Review the trigger and procedure. **Approve skill** writes to the selected hosts. Reload the agent if necessary. Type `/dna-…` in Claude Code or `$dna-…` in Codex to explicitly invoke the saved skill by its generated name.

If GitHub shorthand is unavailable, download the [release](https://github.com/winzysss/skilldna/releases/latest), extract the source and run `node /path/to/skilldna/bin/skilldna.mjs init` from your project. No npm install step is needed for a checkout.

## What gets learned?

| Input | Result |
| --- | --- |
| “Bundan sonra her commit öncesi testleri çalıştır.” | One draft from an explicit decision |
| “Just this once, write a weekly report.” | Skipped |
| “Summarize the weekly report in five bullets.” | Draft after the same normalized request in three distinct sessions |
| “DNA: preparing a client handoff :: List decisions; Link deliverables; Name the next owner” | Custom trigger and numbered steps |
| “Should we always include screenshots?” | Skipped |

The automatic path uses **local phrase matching** in English, Turkish, German, Spanish and French. It detects short instructions, not the meaning of every conversation. It cannot recognize arbitrary paraphrases or judge the quality of an AI response. The examples are tests of detection, not model benchmarks.

For complex work, ask **`/skilldna`** in Claude Code or **`$skilldna`** in Codex to distill a procedure from the visible discussion. This uses your current agent. The [standalone skill](skills/skilldna/SKILL.md) can also draft a file manually in hosts that support custom skills. The ZIP alone does not install background hooks.

## Try without connecting an agent

Download [the self-contained HTML file](https://github.com/winzysss/skilldna/releases/latest/download/SkillDNA-demo.html) and open it in your browser. Try a Turkish instruction, approve a revision, restore it, or test your own examples. The demo uses synthetic data and resets on reload. To build it locally, run `node scripts/build.mjs` and open `docs/index.html`.

## Your project stays in control

- The prompt hook runs locally with no runtime dependencies, telemetry, model calls or transcript reads. The agent itself still handles your original prompt normally.
- The hook receives submitted prompt text, including pasted content. Ignored inputs are not recorded. Early repeat observations keep fingerprints. **Drafts and accepted versions store qualifying text in plain text on disk.** Filters miss some sensitive inputs. Avoid private material and inspect files before sharing.
- `init` writes a runtime under `.skilldna/`, a manual skill in each target, a `UserPromptSubmit` hook in `.claude/settings.local.json` and/or `.codex/hooks.json`, and local ignore entries in `.gitignore`. Already tracked files remain tracked. Review your diff. The configured command uses an absolute path, so run init again if you move the project.
- Approval writes `.claude/skills/dna-*/SKILL.md` and/or `.agents/skills/dna-*/SKILL.md`. SkillDNA refuses to overwrite externally modified managed files. Same-topic revisions need review because they can replace a different preference.
- The review server listens on loopback. Keep its private URL to yourself. Stop it with Ctrl+C. See [storage, limitations and removal](docs/LEARNING.md).

## CLI

Run `node .skilldna/app/bin/skilldna.mjs` with a command below after setup.

| Command | Purpose |
| --- | --- |
| `doctor` | Check local hook registration and counts. Host trust is separate. |
| `probe "Always check tests before a release."` | Explain detection without saving |
| `learn "DNA: planning a sprint :: Review backlog; Estimate capacity"` | Queue a manual example |
| `review` | Start Studio |
| `list` / `show ID` | Inspect recorded skills |
| `approve ID` / `dismiss ID` | Accept a draft or mute the matching instruction |
| `undo ID` | Restore the prior version or retire a first version |
| `uninstall` | Disconnect hooks and remove the unchanged helper. Retain skills and data. |

## Contribute in your own language

Start with **Contribute a case** in the demo. One fictional pair can catch a false positive for everyone. [See the first-contribution guide](CONTRIBUTING.md).

From a checkout, run `node --test` and `node bin/skilldna.mjs check`. There are no dependencies to install. Read the host documentation for [Claude hooks](https://code.claude.com/docs/en/hooks), [Claude skills](https://code.claude.com/docs/en/skills), [Codex hooks](https://developers.openai.com/codex/hooks/) and [Codex skills](https://developers.openai.com/codex/skills/).

MIT licensed. Independent community project.
