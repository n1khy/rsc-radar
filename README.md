# rsc-radar

CLI and programmatic analyzer to visualize React Server Component boundaries and client-side cascades in Next.js App Router projects.

`rsc-radar` parses TypeScript/JSX files with [`@swc/core`](https://swc.rs/), detects top-level `"use client"` directives, traces static and dynamic imports (plus re-exports), and prints a dependency tree showing where server/client boundaries begin and cascade.

## Requirements

- Node.js `>=20`

## Installation

```bash
npm install -g rsc-radar
```

## CLI Usage

```text
rsc-radar [directory] [options]
```

- `directory`: Directory to scan (defaults to `.`)
- `-e, --entry <path>`: Custom entry point relative to `directory` (e.g. `app/page.tsx`)
- `-V, --version`: Print version
- `-h, --help`: Show help

When `-e` is omitted, `rsc-radar` scans `app/` for `**/page.tsx`, `**/layout.tsx`, `**/page.jsx`, and `**/layout.jsx`.

```bash
# Scan the current Next.js project
npx rsc-radar

# Scan a specific directory
npx rsc-radar ./my-app

# Start from a single entry point
npx rsc-radar -e app/(dashboard)/layout.tsx
```

### Example Output

```text
app/layout.tsx (Server)
└── app/providers.tsx (Client Boundary - "use client")
    ├── app/theme.tsx (Client Cascade)
    └── lib/utils.ts (Client Cascade)

--- Radar Summary ---
Total Components: 4
Server-side: 1 (25.0%)
Client-side: 3 (75.0%)
"use client" Boundaries: 1
```

## Programmatic API

```ts
import { runAnalyzer } from 'rsc-radar';

runAnalyzer('./my-app');
runAnalyzer('./my-app', 'app/page.tsx');
```

- `runAnalyzer(dir: string, entry?: string): void` — builds the dependency graph for the discovered entry points (or the single `entry` path) and prints the rendered tree and summary stats to stdout.

## How It Works

1. Parses each reachable file with `@swc/core` (`typescript` + `tsx`, `es2022`).
2. Checks leading top-level expression statements for the `"use client"` directive.
3. Collects `import ...`, `export * from ...`, `export { ... } from ...`, and string-literal `import(...)` specifiers.
4. Resolves relative imports and `@/` path aliases (mapped to `<dir>/`) across `.tsx`, `.ts`, `.jsx`, `.js`, and `index.*` files. External packages are ignored.

## Development

```bash
npm test   # run vitest suite
npm run build   # bundle with tsup and emit .d.ts declarations via tsc
```

## License

Apache-2.0 © [Lunar Paradox](https://lunarparadox.com) / [n1khy](https://github.com/n1khy)
