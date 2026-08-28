# A new integration

```bash
cd automata-server
pnpm new:integration linear
pnpm install
pnpm test
```

That is the whole thing. The rest of this page is what it did and why it is a
script rather than instructions.

## Ten touchpoints, seven of them unchecked

An integration is not one file. It is a library, its package manifest, two
tsconfigs, a Nest project entry, a workspace dependency, an import in the app
module, and a line in the conformance suite.

Seven of those are **configuration no compiler checks**. Forget one and the
failure arrives much later, somewhere else — a missing jest mapping surfaces as
a module-resolution error in an unrelated test.

So the scaffolder writes all of them, or none:

```
libs/integrations/linear-nodes/
  src/integration/linear.integration.ts    LINEAR_INTEGRATION
  src/nodes/example.node.ts                linear.example   ← replace it
  src/linear-nodes.module.ts               LinearNodesModule
  src/index.ts
  package.json  tsconfig.build.json  tsconfig.lib.json
```

and edits, **checking each anchor before writing anything**:

| | |
| --- | --- |
| `nest-cli.json` | a `library` project entry |
| `package.json` | `"@automata/linear-nodes": "workspace:*"` |
| `src/app.module.ts` | the import and the module in `imports` |
| `src/integrations.conformance.spec.ts` | the integration, and the count assertion bumped |

If an anchor has moved, it fails loudly and writes nothing, rather than
half-applying. A rename upstream breaks the scaffolder before it breaks your
tree.

::: tip Why a workspace dependency and not a tsconfig alias
An integration is a *package*. TypeScript, jest and webpack all resolve it
through the `node_modules` symlink pnpm creates from that one line. Aliases
would give three resolvers three chances to disagree — and the one that
disagrees quietly is jest.

`pnpm install` after scaffolding is what creates the symlink. Skip it and
nothing resolves.
:::

## What you edit

**The integration definition** — what a connection to this thing holds:

```ts
export const LINEAR_INTEGRATION: IntegrationDefinition = {
    type: 'linear',
    name: 'Linear',
    description: 'Opens and updates Linear issues',

    configSchema: z.object({
        apiKey: z.string().min(1)
            .describe('A personal API key, from Linear’s settings.'),
    }),

    nodes: [createIssueNode],
};
```

An **empty** `configSchema` means the integration authenticates against
nothing, and the editor will not offer to create a connection for it — which is
right for `logic`, `time` and `debug`, and wrong for anything with an API key.
Give it fields when a node needs one, and mark that node `requiresConnection`.

**The example node.** It exists so the new integration registers *something*
and the conformance suite has a node to check. Replace it —
[writing a node](/extend/node) is the next page.

## The rules the conformance suite enforces

`src/integrations.conformance.spec.ts` runs over every registered integration,
so a new one is covered the moment it is listed. It checks that:

- every node's type is **named for the integration that owns it** —
  `linear.createIssue`, not `createIssue`;
- every config schema has a **JSON Schema form**, because the editor renders
  the form from it;
- `getPorts` **resolves from config it cannot parse** — a node dropped on the
  canvas holds `{}`, and it still has to draw;
- port ids are **unique on each side**, and none is shared between inputs and
  outputs;
- every port is **named** and carries a schema with a JSON Schema form;
- a **trigger has no inputs**.

The last one is a definition, not a preference: a trigger is where data enters.

## Naming

The directory is `<name>-nodes`, the package `@automata/<name>-nodes`, the
module `<Name>NodesModule`, the integration constant `<NAME>_INTEGRATION`, and
node types are `<name>.<verb><Noun>`. The scaffolder derives all of them from
the one argument; the only thing to decide is the name, and it must be
lower-case and hyphenated (`linear`, `google-drive`).

## Publishing

Each integration is a publishable package with `publishConfig` swapping
source-in-workspace for dist-on-registry — so the workspace compiles from
source with no build step, while a consumer gets exactly the built package.

The server's publish workflow is currently **guarded and will refuse**: the npm
scope has not been decided. CI runs install, type-check, tests and a build on
every push.
