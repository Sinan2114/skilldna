# How SkillDNA makes a decision

One event arrives on standard input. The hook checks its event name and project boundary. It uses the submitted prompt, not transcript files or assistant replies. Host-generated turns can sometimes look like user messages. Treat every candidate as untrusted until reviewed.

1. Skip multi-line inputs, more than 480 characters, questions with a question mark, common personal data patterns, and certain quotes or commands. The skip list is intentionally incomplete.
2. A temporary cue in any pack wins over a durable cue. Matching uses Unicode normalization, lowercase and whole words. No stemming, semantic retrieval or translation.
3. A structured `DNA: scope :: action; action` request supplies its own trigger. Otherwise a durable cue plus an action from the same pack makes a draft. A built-in topic suggests a trigger. Unrecognized topics use a generic editable trigger.
4. An ordinary action at the start or end of a four-word task can qualify after three distinct session identifiers. Punctuation, case and some polite prefixes are normalized. A manual `learn` call represents a distinct session unless you pass the same `--session`. Studio also counts each manual submission as a session.
5. Recognized topics or matching custom scopes can propose replacements. Two drafts cannot be activated with identical normalized triggers. This is an overlap check, not a semantic conflict detector. Narrow the trigger before approval if needed. Dismissing mutes that fingerprint. Undo restores history or retires the last version.

## Storage

`.skilldna/state.json` contains at most 500 pending repeat fingerprints and 500 muted fingerprints, plus drafts, active versions and earlier versions. Hashes can still reveal predictable inputs. A qualifying draft retains its source text. A draft file is also available at `.skilldna/drafts/ID/SKILL.md`. Use Studio to edit it. Manual file edits block writes instead of being overwritten. Model training and usage tracking are outside the scope of the detector.

The runtime is copied once at installation. Node must be on the host PATH. The two host settings files must be JSON objects. No global settings are touched. Hook approval and agent skill selection depend on the host. Local checks do not prove the host has trusted the hook. After restarting, submit a sample prompt in the host, then run `node .skilldna/app/bin/skilldna.mjs list`. If no draft appears, check `doctor`, verify hook trust, confirm the current folder and try `probe`.

## Disconnect or remove

Run `node .skilldna/app/bin/skilldna.mjs uninstall` first. This removes the installed event handlers and unmodified helper skills. It leaves unrelated settings, your active generated files, local storage and ignore entries in place. Stop the server and restart your host. After reviewing any data you need, remove only the SkillDNA-owned folders you no longer want. Keep settings files that contain other entries. If the process stopped during a write, verify no SkillDNA process is running before manually removing a stale `.skilldna/write.lock`.

Re-run the same init command to reconnect the same hosts. To choose different hosts, disconnect and move the old local storage aside first. Generated files are never silently imported as new history.
