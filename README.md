# i18n-gap

Compare translation keys and placeholders across JSON locales with configurable CI failure rules.

## Quick start

Open index.html in a modern browser. No server or install step is needed.

```sh
node cli.ts example/en.json example/es.json --source example
node cli.ts example/en.json example/es.json --fail-on missing,extra
```

The first JSON file defines expected strings. Add as many translations as needed. The example contains a changed placeholder and missing key. --source scans common JavaScript and TypeScript extensions for literal t or translate calls.

## CI behavior

Default failure categories are missing and mismatch. Use comma-separated missing, extra, mismatch and unused or specify none for reporting only. Exit 1 indicates selected findings, 2 indicates bad input. Without a source directory unused is null.

Nested objects flatten to dot paths. Only string leaves are supported. Placeholder comparisons use distinct names in {name} and {{name}} syntax. ICU plural rules and dynamically generated keys require manual review.

## Tests

Run `node --test test.mjs` from this folder.

