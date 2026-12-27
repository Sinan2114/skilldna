# Your first contribution

A useful first pull request is a small test that would catch a real mistake. You do not need to install Node or write code.

1. Open the [offline demo](https://github.com/winzysss/skilldna/releases/latest/download/SkillDNA-demo.html). Choose **Contribute a case**.
2. Invent a permanent instruction and a nearly identical temporary instruction. Explain what changed. Never paste private chats, customer details, tokens or real project data.
3. If both outcomes match, choose **Copy JSON**. [Create a new case](https://github.com/winzysss/skilldna/new/main/cases) with a descriptive filename such as `tr-design-exception.json`. Paste the JSON. GitHub may ask you to fork the repository.
4. Commit to your branch and open a pull request. Describe the mistake your example prevents. CI checks every pair. You do not need to rebuild the demo for a case.

```json
{
  "learn": "Bundan sonra her raporda riskleri listele.",
  "skip": "Bugünlük raporda riskleri listele.",
  "why": "Bugünlük limits the request to today."
}
```

If the detector disagrees with your examples, [report a mismatch](https://github.com/winzysss/skilldna/issues/new?template=case.yml). Include expected behavior and language. An issue is useful even if you cannot fix it. English and Turkish reports are welcome.

## Add a language

Copy [packs/es.json](packs/es.json) to `packs/<language>.json`. Keep the trigger phrases short, add common action verbs, and include a realistic positive and negative example. Use a distinct language name. A native speaker should be able to explain each cue. Check other languages for collisions.

## Development

Use Node 20+ and run `node --test`, `node bin/skilldna.mjs check` and `node scripts/build.mjs`. Rebuild the demo after changes to the engine, UI or language packs. Test on narrow and wide screens. Use synthetic inputs. Never commit `.skilldna/` or real hook settings. Prefer small, focused changes. Duplicate examples, automatic translations without review and empty formatting changes are unlikely to be merged.

## Starter ideas

- Cover Turkish exceptions like “şimdilik” in a workflow that otherwise looks permanent.
- Add a time-limited instruction in German, French or Spanish.
- Add a native-reviewed language pack with both examples.
- Reproduce a host compatibility issue with a minimal fictional prompt.

[İlk katkını Türkçe okuyarak yap](docs/TR.md#kod-bilmeden-katkı-ver).
