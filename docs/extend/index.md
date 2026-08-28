# What a node is

A node is a plain object implementing `NodeDefinition`. No base class, no
decorator, no DI:

```ts
export const logNode: NodeDefinition<LogConfig> = {
    type: 'debug.log',
    name: 'Log',
    description: 'Logs data to the worker console',

    configSchema: logConfigSchema,

    async getPorts(config, context) { … },
    async execute(context, input, config) { … },
};
```

Two methods, and they answer different questions:

| | | |
| --- | --- | --- |
| `getPorts` | **design time** — what does this node look like? | called by the editor on every keystroke, by the validator on every save, and once per run |
| `execute` | **run time** — do the work | called once per node run, or once per item inside a fan-out |

`getPorts` must be **cheap and pure**. It takes config that may not parse, and
must return ports anyway.

## The whole contract

```ts
interface NodeDefinition<TConfig = unknown> {
    type: string;                // "integration.name", and it must match
    name: string;
    description?: string;

    configSchema: z.ZodType<TConfig>;

    retry?: RetryPolicy;         // omitted means one try
    timeoutMs?: number;          // per attempt
    requiresConnection?: boolean;
    fan?: 'OUT' | 'IN';          // changes fan-out depth

    getPorts(config, context): Promise<NodePorts>;
    execute(context, input, config): Promise<NodeExecutionResult>;
}
```

A trigger is the same thing plus `trigger: true` and an activation half —
[see the trigger tutorial](/extend/trigger).

## An integration is a family of them

```ts
export const debugIntegration: IntegrationDefinition = {
    type: 'debug',
    name: 'Debug',
    description: 'Built-in nodes for testing workflows',

    configSchema: z.object({}),   // what a connection holds
    nodes: [manualTriggerNode, logNode],

    createClient?: (config) => Promise<unknown>,
};
```

and a Nest module carries it into the app:

```ts
@Integration(debugIntegration)
@Module({})
export class DebugNodesModule { }
```

The decorator is the whole registration. A module that provides a trigger host
lists it in `providers` as usual — the container builds it.

## Where things live

A Nest monorepo with **no `apps/`**: `src/` is the only application and every
feature is a `libs/` project.

```
libs/node             the contract a node is written against
libs/integration      the registry, connections, single-node test
libs/workflow         versions, validation, scheduling, execution, triggers
libs/config           environment, validated at boot
libs/database         TypeORM wiring
libs/integrations/*   one directory per integration
```

`@automata/node`, `@automata/integration` and every integration are
**publishable packages**, resolved through pnpm workspace links — not tsconfig
aliases. That matters: TypeScript, jest and webpack all resolve them through
the `node_modules` symlink pnpm creates, so there is one resolver instead of
three that can disagree. (The one that disagrees quietly is jest.)

Only `config`, `database` and `workflow` are internal, and they are resolved
through aliases.

## The three rules

**A port means wait; config means know.** The single most consequential rule in
the codebase. [Read it before designing a node](/guide/ports-or-config).

**A node that cannot tell says `unknown`.** Never a guess. Every schema you
declare deepens the editor's completion for everything downstream; every one
you fake sends someone down a path that fails at run time.

**Describe everything.** `.describe()` on every config field and every port
schema becomes the `description` in JSON Schema, which becomes the ⓘ tooltip in
the editor. In the snapshot behind this site that is 92 config fields and 67 ports,
and every single one carries a description.
A port's *name* says nothing about what it means.

## Next

- [A new integration](/extend/integration) — the scaffolder, and the ten
  touchpoints it writes
- [A new node](/extend/node) — config, ports, execute, failure
- [A new trigger](/extend/trigger) — the half that lives outside a run
- [Connections and clients](/extend/connections)
- [Testing what you wrote](/extend/testing)
