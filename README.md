# get-automata.github.io

The documentation site for [Automata](https://get-automata.github.io) —
a workflow-automation tool in two repositories:
[`automata-server`](https://github.com/get-automata/automata-server) (the
engine) and [`automata-web`](https://github.com/get-automata/automata-web)
(the editor).

Built with [VitePress](https://vitepress.dev). Deployed to GitHub Pages on
every push to `main`.

```bash
pnpm install
pnpm docs:dev        # http://localhost:5173
pnpm docs:build
pnpm docs:preview
```

## How the reference stays true

Every table on an [integration page](docs/integrations/) — config fields, their
types, defaults and descriptions, and the ports — is rendered from a snapshot
of the server's own metadata, not from prose someone has to remember to update.

```
docs/.vitepress/data/
  integrations.json     GET /integrations
  nodes.json            GET /integrations/nodes
  ports.json            POST /integrations/nodes/ports, each node alone
```

Refresh it against a running server:

```bash
cd ../automata-server && pnpm start:dev     # in another terminal
pnpm sync                                   # or AUTOMATA_API=… pnpm sync
```

**The snapshot is committed on purpose.** A docs build that needed a running
API could not be built from a clean checkout — which is exactly what CI does.

The prose around the tables is hand-written in the markdown, so the two never
fight: there is one copy of each fact, and the generated half is generated at
build time rather than checked in twice.

`docs/.vitepress/data/reference.data.mts` is the loader; the components that
render it live in `docs/.vitepress/theme/components/`.

### Ports are a partial answer

A node's ports depend on its config *and* on what is wired into it, so they are
resolved per graph. The snapshot captures each node **alone, with empty
config** — the shape it has the moment you drag it onto the canvas. Nodes whose
ports grow from config (`logic.switch`, `logic.merge`) say so in their own
prose; there is no config the snapshot could pick that would be right for
everyone.

## Layout

```
docs/
  index.md                 the home page
  guide/                   what Automata is, and how the model works
  integrations/            one page per integration, tables generated
  extend/                  writing an integration, a node, a trigger
  reference/               HTTP API, configuration, validation issues
  public/logo.svg          also the favicon
  .vitepress/
    config.mts             nav, sidebar, search
    data/                  the snapshot and its loader
    theme/                 brand palette and the reference components
scripts/sync-reference.mjs
```

## Conventions

**Headings stay in markdown.** VitePress builds the right-hand outline from the
markdown source, not from rendered HTML, so a component that emitted its own
`<h3>` would render a page whose outline was empty. Each node gets a markdown
heading with an explicit anchor, and `<NodeDetail type="…" />` under it:

```md
### Send mail {#smtp-sendmail}

<NodeDetail type="smtp.sendMail" />
```

The anchor is the node type with non-alphanumerics replaced by hyphens, which
is what `NodeIndex` links to.

**Dead links fail the build.** `ignoreDeadLinks` is off, deliberately: the
reference is generated from a snapshot that can move under the prose.

**The palette is the app's**, built at hue 272 — the purple heart of the logo's
259°→348° sweep — so the docs and the editor are visibly the same product. Both
the light and dark blocks define every token they touch; one missing from the
dark block silently falls back to its light value.
