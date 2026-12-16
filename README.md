# i18n-gap

A dependency-free **Node.js 24+** CLI for comparing nested JSON translation catalogs, identifying missing or extra keys, detecting placeholder-name mismatches, and optionally reporting reference-locale keys without recognized literal translation calls in source.

Designed for **CI triage**, not for complete ICU MessageFormat parsing or a replacement for your application's i18n runtime.

## Quick start

```sh
node cli.ts example/en.json example/es.json
node cli.ts example/en.json example/es.json --source example
node cli.ts example/en.json example/es.json --source example --fail-on missing,extra,mismatch,unused
node --test test.mjs
```

No package installation required. The **first positional file** is the reference locale; supply one or more other locale JSON files. A UTF-8 BOM is accepted. Nested object keys are flattened to dot paths.

## Checks and CLI statuses

| Category | Description |
| --- | --- |
| `missing` | Key in reference catalog absent from a target locale |
| `extra` | Key in target locale absent from reference |
| `mismatch` | Different **sets of placeholder names** in two translations |
| `unused` | Reference key not found in literal `t(...)` or `translate(...)` source calls (only with `--source`) |

`--fail-on` accepts a comma-separated set from `missing,extra,mismatch,unused`. Default: `missing,mismatch`. Use `--fail-on none` by itself for reporting without failing. Selecting `unused` requires `--source DIR`.

- **Exit 0:** none of the selected categories has findings.
- **Exit 1:** at least one selected category has findings.
- **Exit 2:** malformed input, invalid flags, unreadable files, or incompatible JSON schema.

The CLI writes JSON containing a `reports` entry per target locale with keys `file`, `missing`, `extra`, `mismatch`, `placeholders`, plus `unused` (array with `--source`, otherwise `null`).

## Example

`example/en.json` contains:

```json
{"account":{"hello":"Hello {{name}}","save":"Save"}}
```

`example/es.json` contains:

```json
{"account":{"hello":"Hola {{user}}"}}
```

The Spanish locale is missing `account.save` and has a placeholder mismatch for `account.hello` (`name` versus `user`). With `--source example`, the source's `t('account.hello')` call leaves `account.save` as a potential unused key.

Placeholder detection supports distinct Unicode names inside `{name}` or `{{name}}` forms. Repeated occurrences and ordering are ignored. Nested strings are supported; arrays, non-string leaves, empty keys, and duplicate flattened names are rejected.

## Architecture

```mermaid
flowchart LR
  A["Reference locale JSON"] --> B["Validate and flatten keys"]
  C["Target locale JSON files"] --> D["Validate and flatten keys"]
  B --> E["Compare key sets and placeholders"]
  D --> E
  F["Optional JS/TS/MDX source"] --> G["Scan literal translation calls"]
  B --> G
  E --> H["JSON report"]
  G --> H
  H --> I["CI exit status from --fail-on"]
```

`flatten()` validates nested catalogs, `compare()` computes locale differences and placeholder mismatch keys, and `unused()` examines text for recognized static call forms. Source scanning skips common build/dependency folders, hidden directories, declaration files, and `public/`.

## Tests

```sh
node --test test.mjs
```

Eight `node:test` cases cover Unicode and repeated placeholders, malformed catalog shapes, literal call detection, multiple locales, flags/exit codes, nested keys, and token-order independence. Tests reviewed statically, not executed in this audit.

## Limits and interpretation

- Placeholder matching is **not** full ICU plural/select/message syntax validation. Literal escaping and nested message constructs may require framework-specific tooling.
- Source key usage is regex-based. Aliased functions, dynamic keys, templated/constructed names, comments, and literals outside actual calls can mislead findings.
- A source finding labeled `unused` is **not proof** that the key can be deleted; server templates, external consumers, and runtime key construction may still require it.
- Files are read into memory, and the scanner has no explicit size or recursion limits.
- Translation values are not emitted, but keys, source paths, and placeholder labels may still be confidential.
- No CI workflow or integration with a specific i18n framework is bundled.

## Structure

`cli.ts` — catalog validator, comparator, source scanner and CLI; `example/en.json`, `example/es.json`, `example/view.ts` — illustrative mismatch; `test.mjs` — tests.

## Contributing

Use minimal reference/target JSON fixtures and a reproducible expected report when proposing more message-format or source-detection support.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Aaditya Singh.
