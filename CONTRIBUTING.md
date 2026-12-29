# One good example is a contribution

Use invented examples. Never include personal conversations, private code, real customers or account details.

## No setup

[Send a pair of instructions](https://github.com/winzysss/skilldna/issues/new?template=case.yml). Tell us which should persist and which should expire. An issue is useful when the detector gets it wrong.

## Your first pull request from GitHub

1. Pick a [starter issue](https://github.com/winzysss/skilldna/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or a missing example. Check for duplicates.
2. [Create a case file](https://github.com/winzysss/skilldna/new/main/cases). GitHub may ask you to fork. Give it a descriptive name such as `tr-weekly-risks.json`.
3. Copy this structure, replacing the example with a new situation. Choose a pair where a small change alters the intent.

```json
{
  "learn": "Bundan sonra her raporda riskleri listele.",
  "skip": "Bugünlük raporda riskleri listele.",
  "why": "Bugünlük limits the request to today."
}
```

4. Commit to your fork, open a pull request and explain the distinction. GitHub Actions checks the examples. If you prefer the local panel, use **Contribute a case** to try your pair and copy the JSON.

## Add a language, a lesson or a skill

- Copy [packs/es.json](packs/es.json) for a language you know. Include durable cues, one-off exceptions, action verbs and an example pair. Explain ambiguous phrases.
- Add a paraphrase to [automatic feedback](lib/auto.mjs). Use `feedback` for a correction that should repeat and `taste` for a clear lasting preference. Include a nearby negative example in [the tests](test/auto.test.mjs).
- Add a short fictional failure and the observable check that prevents it to an appropriate workflow. Avoid universal rules from one person's taste.
- For the [community library](skills/README.md), create `skills/your-name/SKILL.md`. Keep the folder and frontmatter name identical. Include a narrow description, an example trigger and an exception. Use a single-line description (up to 340 characters), a short Markdown body (up to 3,000 characters) and a heading. Test with `node bin/skilldna.mjs library`. The catalog reads SKILL.md files directly. Each entry must solve a distinct task. Explain how you tested it.

Run `node --test` and `node bin/skilldna.mjs check` with Node 20+. No install is needed. Maintain project scope and review before activation. Never commit `.skilldna/`, local host settings or copied transcripts.

[Türkçe katkı rehberi](docs/TR.md#kod-bilmeden-katkı-ver)
