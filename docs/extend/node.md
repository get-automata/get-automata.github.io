# A new node

A worked example: `linear.createIssue`. It needs a connection, takes its values
from config, and emits the created issue.

## 1. The config schema

zod, with a `.describe()` on every field. The description becomes JSON Schema's
`description`, which becomes the ⓘ tooltip beside the field in the editor —
that is the only place the reasoning reaches the person using the node.

```ts
import { z } from 'zod';
import { expressible } from '@automata/node';

export const createIssueConfigSchema = z.object({
    team: expressible(z.string().trim().min(1))
        .describe('The team’s key, like ENG. Issues belong to a team in Linear.'),

    title: expressible(z.string().trim().min(1))
        .describe('The issue title.'),

    description: expressible(z.string()).default('')
        .describe('Markdown body. Usually built from something upstream.'),

    priority: z.number().int().min(0).max(4).default(0)
        .describe('0 none, 1 urgent, 4 low — Linear’s own scale.'),
});

export type CreateIssueConfig = z.infer<typeof createIssueConfigSchema>;
```

Three things to get right here:

**`expressible()` marks a field that may vary per run.** It accepts *either* a
literal matching the schema or an expression, so a version holding one still
validates at save time. The static type stays `T` — by the time `execute` runs
the expression has been resolved and the config re-parsed, so node code never
sees an `ExpressionRef` and needs no narrowing.

::: warning Never mark a field `getPorts` reads
Ports are resolved at design time, at save time, and once per run **before any
node has produced anything**. An expression there could never be evaluated.

That is why `logic.switch`'s case names are plain config: they *are* the ports.
:::

**Give every field a default where one makes sense.** A node dropped on the
canvas holds `{}`, and only a *published* version has to be fully configured. A
default is what lets someone park a half-built graph.

**Ask the port question for each value.** Does the node have to *wait* for it,
or collect several? Then it is a port. Otherwise it is config.
[Ports or config](/guide/ports-or-config) is the rule, and getting it wrong is
the most common way a node ends up unpleasant to use.

## 2. `getPorts`

```ts
import { controlPort } from '@automata/node';

async getPorts(config, context) {
    return {
        inputs: [controlPort()],

        outputs: [
            {
                id: 'ISSUE',
                name: 'Issue',
                schema: z.object({
                    id: z.string(),
                    identifier: z.string(),
                    url: z.string(),
                    title: z.string(),
                }).describe(
                    'The created issue. Read the link as nodes.<id>.ISSUE.url.',
                ),
            },
        ],
    };
}
```

`controlPort()` is the standard single input: `unknown`, `COLLECTION`, not
required. It carries **order, not data** — "create this once that has
happened".

### It must survive config it cannot parse

`getPorts` is called with whatever the node currently holds, which on a fresh
node is `{}`. It must return ports anyway. The conformance suite checks this,
because a node that throws here takes the editor down rather than drawing
itself without handles.

### Describing the output is what deepens completion

`schema` on an output port is what the editor completes against downstream. A
port declared `z.unknown()` stops completion dead at that node; one that
declares its shape lets someone write `nodes.<id>.ISSUE.url` with the field
offered to them.

**This is the highest-leverage thing you can do for the person using your
node**, and it is the reason `logic.transform` and `logic.if` derive their
outputs rather than shrugging.

### Reading what arrived

`context.inputs` holds the schema of the value arriving at each input port,
resolved by walking the graph in topological order — so a node can describe its
output in terms of its input:

```ts
async getPorts(config, context) {
    const carried = context?.inputs?.INPUT ?? z.unknown();

    return {
        inputs:  [{ id: 'INPUT',  name: 'Input',  schema: carried }],
        outputs: [{ id: 'OUTPUT', name: 'Output', schema: carried }],
    };
}
```

A port is **absent** from `context.inputs` when nothing is wired to it, when
its sources disagree, or when the graph was not sent. Absent means *unknown*,
never *empty*: fall back to `z.unknown()` rather than claiming a shape.

For a `COLLECTION` port the schema is the **element** schema, matching what the
port itself declares.

## 3. `execute`

```ts
async execute(context, input, config) {
    const client = clientFor(context, createIssueNode.type);

    const issue = await client.createIssue({
        teamKey:     config.team,
        title:       config.title,
        description: config.description,
        priority:    config.priority,
    });

    context.logger.info(`Opened ${issue.identifier}`);

    return {
        outputs: {
            ISSUE: issue,
        },
    };
}
```

`outputs` is keyed by **port id**. A port left out of it emits nothing, and
everything downstream of that port is skipped — which is exactly how
`logic.if` works:

```ts
return { outputs: { [result ? 'TRUE' : 'FALSE']: value } };
```

`input` is keyed by port id too. A `COLLECTION` port arrives as an array.

`context` carries `executionId`, `workflowId`, `workflowVersionId`, `nodeId`,
`executionInput`, `connection`, `logger` and an optional `signal`.

## 4. Failing

Two error classes, and the difference decides retrying:

```ts
import { NodeExecutionError, NodeConfigurationError } from '@automata/node';
```

| | |
| --- | --- |
| `NodeExecutionError` | the work ran and threw. May be worth repeating. |
| `NodeConfigurationError` | a settled fact about the configuration — a missing connection, config that no longer matches its schema, an expression that cannot resolve. **Never** worth repeating. |

::: warning Renaming `NodeConfigurationError` changes runtime behaviour
Temporal reads the class name into `nonRetryableErrorTypes`.
:::

`NodeExecutionError` takes `{ message, nodeId, nodeType, portId?, cause?,
details? }`. Name the node in the message: an execution list showing "Request
failed" ten times is not a diagnosis.

## 5. Retry and timeout

```ts
export const createIssueNode: NodeDefinition<CreateIssueConfig> = {
    …
    retry: { maximumAttempts: 3, initialIntervalMs: 1_000, backoffCoefficient: 2 },
    timeoutMs: 30_000,
};
```

**Omitting `retry` means one try**, and that is the default on purpose:
retrying is only safe for nodes whose author says it is. Creating an issue
twice is two issues. Reading is usually safe; writing usually is not, unless
the API is idempotent.

Backoff is exponential and capped, and deliberately has **no jitter** — the
policy is read inside a replayable workflow, so it has to be deterministic. A
workflow node can override the policy per placement.

## 6. Register it

```ts
// src/integration/linear.integration.ts
nodes: [createIssueNode],

// src/index.ts
export * from './nodes/create-issue.node';
```

That is all. The decorator on the module already carries the integration into
the registry.

## 7. Check it

```bash
pnpm test
```

The [conformance suite](/extend/integration#the-rules-the-conformance-suite-enforces)
covers the new node automatically. Then try it for real, without building a
workflow around it:

```bash
curl -X POST localhost:1337/integrations/nodes/test \
  -H 'content-type: application/json' \
  -d '{ "type": "linear.createIssue",
        "config": { "team": "ENG", "title": "From Automata" },
        "connectionId": "…" }'
```

[More on testing →](/extend/testing)
