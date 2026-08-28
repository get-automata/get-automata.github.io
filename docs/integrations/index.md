# Integrations

An **integration** is a family of nodes that talk to one thing, plus the shape
of the credentials they need.

<SiteStats />

<IntegrationIndex />

## How to read these pages

Every table on them is generated from the server's own schemas — the same
`GET /integrations/nodes` the editor's sidebar is built from — so a node's
config fields, their types, their defaults and their descriptions are the
node's, not a summary of it. The prose around them is hand-written.

Two conventions worth knowing before you start:

<span class="schema-fx">fx</span> on a config field means it accepts an
[expression](/guide/expressions) as well as a literal — <code v-pre>{{ … }}</code> inside a
string, or `{ "$expr": "…" }` for the whole value.

<span class="port-mode">many</span> on a port means it is a **collection**:
several edges may converge on it and the values accumulate into an array. A
port without it takes at most one edge.

An asterisk marks a required config field, or a port that must be connected.

::: info Ports are resolved per graph
The ports shown are the node **alone, with empty config** — what it looks like
the moment you drag it out. Several nodes grow ports from their config
(`logic.switch` one output per case, `logic.merge` one input per source) and
those pages say so.

A port's *schema* also depends on what is wired into it, which is why
completion gets deeper the more the graph declares. See
[nodes and ports](/guide/nodes-and-ports#they-are-resolved-per-graph-not-per-type).
:::

## Which ones need credentials

Eight integrations declare connection fields. `logic`, `time` and `debug`
declare none — a connection to them would be a name and nothing else, so the
editor does not offer to create one. `http` and `mastra` sit in between:
`http`'s connection is optional, and `mastra`'s is a bare URL.

[How connections work →](/guide/connections)

## Adding your own

`pnpm new:integration <name>` writes the library and every registration point.

[The tutorial →](/extend/integration)
