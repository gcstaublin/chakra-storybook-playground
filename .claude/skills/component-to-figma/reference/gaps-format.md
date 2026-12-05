# Gaps format: `docs/gaps/<name>.gaps.json`

One file renders both reports: `scripts/render-gaps-md.mjs` (markdown) and `figma/build-report.js` (Figma). Example: `docs/gaps/button.gaps.json`. Markdown backticks are fine in strings; they're stripped for Figma.

```jsonc
{
  "component": "Button",
  "date": "YYYY-MM-DD",
  "source": "src/components/Button/recipe.ts",
  "figma": { "file": "…", "page": "Button v2", "componentSet": "Button (72 variants)" },
  "status": "one line",
  "summary": "two or three sentences",
  "groups": [
    {
      "title": "Token coverage",
      "description": "one line",
      "gaps": [
        {
          "id": "T1",              // group letter + number; next steps refer to these
          "kind": "Code",          // where the fix lives: Code | Figma | Both | Browser
          "severity": "Med",       // High | Med | Low
          "item": "Border width",
          "current": "what happens today",
          "opportunity": "what to change, and where"
        }
      ]
    }
  ],
  "questions": [{ "title": "…", "body": "…" }],   // design choices that may not be intended
  "loadingOptions": {                              // or "optionBlocks": [{ "title", "problem", "options" }] for several
    "problem": "…",
    "options": [{ "title": "…", "body": "…", "recommended": true }]
  },
  "nextSteps": ["…"]
}
```

Use `optionBlocks` when there are several open problems (example: `docs/gaps/input.gaps.json`); both renderers accept either form.

Suggested groups, in order: **Token coverage** (T: literals and layer skips from `manifest.findings`), **Decided by the browser or Chakra** (B: from the Storybook measurements), **Figma limits** (F: from `plan.unmapped` and the translation rules), **Repo and sync** (R: drift and anything else found along the way).
