# How SkillDNA makes a decision

One event arrives on standard input. The hook checks its event name and project boundary. It uses the submitted prompt, not transcript files or assistant replies. Host-generated turns can sometimes look like user messages. Treat every candidate as untrusted until reviewed.

1. Skip multi-line inputs, more than 480 characters, questions with a question mark, common personal data patterns, and certain quotes or commands. The skip list is intentionally incomplete.
2. A temporary cue in any pack wins over a durable cue. Matching uses Unicode normalization, lowercase and whole words. This phrase check is separate from the feedback classifier and assistant reasoning.
3. A structured `DNA: scope :: action; action` request supplies its own trigger. Otherwise a durable cue plus an action from the same pack makes a draft. A built-in topic suggests a trigger. Unrecognized topics use a generic editable trigger.
4. An ordinary action at the start or end of a four-word task can qualify after three distinct session identifiers. Punctuation, case and some polite prefixes are normalized. A manual `learn` call represents a distinct session unless you pass the same `--session`. Studio also counts each manual submission as a session.
5. Recognized topics or matching custom scopes can propose replacements. Two drafts cannot be activated with identical normalized triggers. This is an overlap check, not a semantic conflict detector. Narrow the trigger before approval if needed. Dismissing mutes that fingerprint. Undo restores history or retires the last version.

## One profile for this computer

`init --global` installs the authoring skill and enables automatic drafts for both local hosts. It uses the default `~/.claude/settings.json` and `~/.codex/hooks.json` settings. It preserves other hooks. Custom host configuration directories are unsupported. This mode writes its runtime and review queue under `~/.skilldna` and approved instructions to `~/.claude/skills` and `~/.agents/skills`. It does not edit project files or sync across devices.

The global hook receives prompts sent from any local project where the host allows it. A few project-specific phrases such as “in this project” are skipped. Filters are incomplete. Remove sensitive details from drafts before approval. Similar feedback can accumulate across projects. For recognized topics the hook refers to matching active skill IDs. Skill selection remains up to the assistant. Project requirements and current instructions take priority.

Use these commands in PowerShell or a POSIX shell.

```sh
node "$HOME/.skilldna/app/bin/skilldna.mjs" doctor
node "$HOME/.skilldna/app/bin/skilldna.mjs" review
```

**Existing project installations.** An enabled local installation keeps capturing its own drafts. In a trusted project directory, `node "$HOME/.skilldna/app/bin/skilldna.mjs" import . --global` queues only eligible approved procedures for a fresh review. Nothing is activated by importing. Pending changes, previous versions, original prompts and session IDs are omitted. Matching topics or triggers are skipped to avoid overwriting work. To switch capture to the user hook, run `node .skilldna/app/bin/skilldna.mjs uninstall` there. Older approved local skills remain available.

**Stop user-level capture.** Run `node "$HOME/.skilldna/app/bin/skilldna.mjs" uninstall`. This leaves approved skills and data intact. Use the user runtime with `list` and `undo ID` to retire approved skills individually. Adding `--global` to the distributed CLI also selects this profile.

## Storage

`.skilldna/state.json` contains at most 500 pending repeat fingerprints and 500 muted fingerprints, plus drafts, active versions and earlier versions. Hashes can still reveal predictable inputs. A qualifying draft retains its source text. A draft file is also available at `.skilldna/drafts/ID/SKILL.md`. Use Studio to edit it. Manual file edits block writes instead of being overwritten. Model training and usage tracking are outside the scope of the detector.

The runtime is copied once at installation. Node must be on the host PATH. The two host settings files must be JSON objects. Project-only installs leave user settings untouched. Hook approval and agent skill selection depend on the host. Local checks do not prove the host has trusted the hook. After restarting, submit a sample prompt in the host, then run `node .skilldna/app/bin/skilldna.mjs list`. If no draft appears, check `doctor`, verify hook trust, confirm the current folder and try `probe`.

## Disconnect or remove

Run `node .skilldna/app/bin/skilldna.mjs uninstall` first. This removes the installed event handlers and unmodified helper skills. It leaves unrelated settings, your active generated files, local storage and ignore entries in place. Stop the server and restart your host. After reviewing any data you need, remove only the SkillDNA-owned folders you no longer want. Keep settings files that contain other entries. If the process stopped during a write, verify no SkillDNA process is running before manually removing a stale `.skilldna/write.lock`.

Run the same setup command to reconnect the same hosts. To add hosts to an existing global profile use the desired setup option. Generated files are never silently imported as new history.

## Learning from a correction

Basic `init` can send a short reminder for some feedback cues. Opt in with `init --auto` to enable the following behaviors.

1. The local detector checks short English and Turkish feedback against six sets of examples. For unfamiliar wording, a [nearest-neighbour classifier](../lib/intent.mjs) compares words and character trigrams weighted by inverse document frequency. A topic cue, a minimum score and a margin over other topics limit weak guesses. It knows about camera clipping, shake, reply length, duplicate submissions, mobile overflow and flaky tests. A recurrence marker or explicit preference can create a draft immediately. Otherwise it needs two distinct sessions. It can miss negation or guess wrong.
2. For other eligible prompts, the hook asks the running Claude Code or Codex assistant to compare the intended correction by meaning. The assistant can choose a generic label, reuse it for a paraphrase in another language and send a short proposed check. The first report saves only the label and a session fingerprint. A second distinct session with the same label can create a draft. At most 50 pending labels are retained. The host can miss the match. Labels and proposed checks are untrusted, and the session code is a counting aid only.
3. After a verified bug fix the assistant can call `reflect` with a scope or ID, an action and the expected result. This writes a check for review. SkillDNA cannot verify the assistant ran the test. Check the evidence in your chat. A new check can be appended to a known rule without changing the active copy until approval.

The local process makes no model requests, reads no transcripts and downloads no model weights. Your active assistant can consume context and tool calls under its existing settings. Do not include private text in labels or instructions. Auto mode skips recognized one-off wording, questions, common sensitive inputs and requests to skip learning. Its safeguards are incomplete.

## Host support

| Tool | Personal skills | What happens when you send a prompt |
| --- | --- | --- |
| Claude Code | `~/.claude/skills` | UserPromptSubmit runs the local detector and can request reflection |
| Codex | `~/.agents/skills` | UserPromptSubmit runs the local detector and can request reflection |
| Cursor | `~/.cursor/skills` | beforeSubmitPrompt runs the local detector for single-root workspaces. No reflection hint |
| GitHub Copilot | `~/.copilot/skills` | Personal skills only, no hook |

`setup` starts with Claude Code and Codex. A fresh `setup cursor` or `setup copilot` selects only that tool. `setup all` adds all four. On upgrade, targets are additive and existing approvals are copied to new destinations. Some clients can also discover the shared .agents directory. Use only the hosts you need. Cursor adds an entry in `~/.cursor/hooks.json` and preserves unrelated entries. Project-only setup supports Claude Code and Codex. Check trust settings and restart after installation. Host support varies by version. A successful doctor check tests file configuration only.

## Review and undo

Open Studio with `node "$HOME/.skilldna/app/bin/skilldna.mjs" review`. Library contains five example skills in this release. Select one to review, edit or dismiss it. Library drafts use their own scope and can overlap a personal preference. No automatic activation or community uploads.

When a draft replaces an active rule, Studio flags possible conflicts in selected game engines, package managers, test tools, verbosity and negation. Read both rules. Approving a replacement can remove earlier steps. These checks are heuristic. Use Restore previous to roll back. After 90 days, or when an older release lacks an approval date, Review due is a reminder. Still current resets the date. Nothing expires automatically.

## Command reference

For explicit context-based review, invoke the skill with `/skilldna` in Claude Code or `$skilldna` in Codex. The assistant considers the conversation it can see. If a lesson belongs with an existing skill, it can use `lesson ID "Check camera movement near walls"` to append a check. This keeps the existing steps in a draft until review. A reversal is a different change. Inspect active rules before replacing them.

Run `node .skilldna/app/bin/skilldna.mjs` with one of the following commands after init.

| Command | Effect |
| --- | --- |
| `doctor` | Inspect registered hooks and counts |
| `probe "Always check tests before a release."` | Explain the detector without saving |
| `learn "DNA: planning a sprint :: Review backlog; Estimate capacity"` | Queue a custom draft |
| `lesson ID "Test the camera in a narrow passage."` | Propose an additional check |
| `review` | Open the local review server |
| `list` or `show ID` | Inspect drafts and active skills |
| `approve ID` or `dismiss ID` | Apply a draft or mute it |
| `undo ID` | Restore the previous rule or retire the first version |
| `uninstall` | Disconnect hooks, retaining active skills and data |

Install with `init claude`, `init codex` or `init` for both. This writes `.claude/settings.local.json` and/or `.codex/hooks.json`, helper files, `.skilldna/` and ignore entries. Previously tracked files stay tracked. Existing settings must be valid JSON. Skills are installed under `.claude/skills/` and/or `.agents/skills/`. Run init again from the release if you move the project. Use the same target set when upgrading. Stop the panel with Ctrl+C.
