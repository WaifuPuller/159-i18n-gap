# i18n-gap

Compare translation keys and placeholders across JSON locales with configurable CI failure rules.

## Quick start

Run with Node.js 24 from this checkout. No dependency installation is needed.

```sh
node cli.ts example/en.json example/es.json --source example
node cli.ts example/en.json example/es.json --fail-on missing,extra
node cli.ts example/en.json example/es.json --source example --fail-on none
```

The first JSON file defines expected strings. Add as many translations as needed. The example contains a changed placeholder and missing key. --source scans common JavaScript and TypeScript extensions for literal t or translate calls.

## CI behavior

The first example exits 1. Spanish lacks account.save and uses user where account.hello expects name. Each report lists the expected and actual placeholder names so you can fix the locale without printing translation values. The example source references only account.hello, so account.save also appears under unused. Reports include paths and identifiers. Keep them within your team.

Default failure categories are missing and mismatch. Use comma-separated missing, extra, mismatch and unused or specify none for reporting only. Exit 1 indicates selected findings, 2 indicates bad input. Without a source directory unused is null.

Use none alone. Selecting unused requires --source. If a file fails to load, check its path and UTF-8 JSON syntax. Nested objects flatten to dot paths. Empty keys, duplicate flattened paths, arrays and non-string leaves are rejected. Placeholder comparisons use distinct names in {name} and {{name}} syntax. This is not a syntax validator. ICU plural rules, escaped strings, dynamically generated keys and calls embedded in strings need manual review. Source scanning is local and read-only.

## Tests

Run `node --test test.mjs` from this folder.

