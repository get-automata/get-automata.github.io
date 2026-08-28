# Connections and clients

If your integration needs credentials, two things follow: a schema saying what
a connection holds, and — usually — a `createClient` that turns one into
something the nodes can use.

## The schema

```ts
export const linearConnectionSchema = z.object({
    apiKey: z.string().trim().min(1)
        .describe('A personal API key, from Linear’s settings.'),

    baseUrl: z.string().url().optional()
        .describe('For a self-hosted endpoint. Leave empty for the hosted API.'),
});

export const LINEAR_INTEGRATION: IntegrationDefinition = {
    type: 'linear',
    name: 'Linear',
    configSchema: linearConnectionSchema,
    nodes: [createIssueNode],
    createClient: async config => new LinearApi(config),
};
```

Then mark the nodes that need it:

```ts
requiresConnection: true,
```

which makes two things true: a workflow using the node must give it a
`connectionId` — the validator rejects it with `CONNECTION_REQUIRED` on publish
— and `context.connection` is guaranteed to be set during execution.

::: warning `.default()` makes a field required in the form
zod's `toJSONSchema()` lists a defaulted field in `required`, because after
parsing it is always present. The connection form is built from that JSON
Schema, so the two overrides nobody sets become two boxes everybody has to fill
in.

Use `.optional()` and put the default **in the client** instead. That is why
Notion's `version` and `baseUrl`, AMQP's `port` and OpenAI's `baseUrl` are all
optional with the default living one layer down.
:::

An **empty** `configSchema` means the integration authenticates against
nothing, and the editor will not offer to create a connection — right for
`logic`, `time` and `debug`.

## The client

`createClient(config)` returns whatever you like, and it lands on every node as
`context.connection.client`. Reach for it through a narrow helper rather than
casting at each call site:

```ts
export function clientFor(
    context: NodeExecutionContext,
    nodeType: string,
): LinearApi {
    const client = context.connection?.client;

    if (!(client instanceof LinearApi)) {
        throw new NodeExecutionError({
            message: `Node "${context.nodeId}" has no Linear connection`,
            nodeId: context.nodeId,
            nodeType,
        });
    }

    return client;
}
```

It is built **once per connection per execution** and shared between every node
using it — so it should be cheap to construct, and it must not hold state that
one node could corrupt for another.

::: info Triggers do not get it
`TriggerActivationContext.connection.client` is deliberately unset. The pooled
client is shared, so a subscription built on it could not be torn down on
`deactivate()` without breaking the nodes using it. A trigger that needs a live
connection opens its own from `config`.
:::

A stateless HTTP client is the easy case: `fetch` with the auth header baked
in, and nothing to close. Sockets and pools are where the pooling rule starts
to bite — see `postgres` and `amqp` for how they handle it.

## Errors worth translating

The most valuable thing a client does is turn a bare status code into the
sentence that explains it. Notion's is the model: a 404 there almost never
means "gone", it means the page has not been **shared with the integration**,
and the client says so rather than passing `404` along.

Look for the mistake your API punishes with a misleading error, and name it.

## What the API will and will not return

Connection `config` is **write-only**. The public shape omits it and reports
`configuredFields` — the key names — so a UI can show *that* a field is set but
never its value.

Nothing you write should undo that: do not echo config back in a node's output,
in a log line, or in an error message. `context.logger` output goes to the
worker console, which is not the same as private.

::: danger It is stored in plain text
There is no encryption at rest and no authentication in front of any endpoint.
Write-only over the API keeps credentials off the screen; it does not keep them
off the disk.
:::

[Using connections →](/guide/connections)
