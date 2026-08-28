# HTTP API

Everything the editor does is a request you can make yourself. There is no
client library and no versioning — the editor talks to these routes directly.

::: danger No authentication
Every endpoint below is open. `GET /connections` answers 200 to anyone who can
reach the port. Bind it to localhost, and do not put it on a network you do not
control.
:::

## Integrations and nodes

| | |
| --- | --- |
| `GET /integrations` | every integration, with the schema a connection to it needs |
| `GET /integrations/nodes` | every node type: `type`, `name`, `description`, `integrationType`, `requiresConnection`, `trigger`, and `config` as JSON Schema |
| `POST /integrations/nodes/ports` | resolved ports for a graph |
| `POST /integrations/nodes/test` | run one node |

`GET /integrations/nodes` returns **no ports**. Ports depend on config and on
what is wired in, so they are resolved per graph:

```json
POST /integrations/nodes/ports
{
  "nodes": [{ "id": "n1", "type": "logic.switch", "config": { "cases": [ … ] } }],
  "edges": [{ "sourceNodeId": "n1", "sourcePortId": "DEFAULT",
              "targetNodeId": "n2", "targetPortId": "INPUT" }]
}
```

`edges` is optional — resolving a node out of context is a legitimate question,
and the answer is `unknown` where a schema would have needed the graph. `id` is
optional too, but without it a node cannot be an edge's endpoint, so a request
that sends edges and no ids resolves as if it sent neither.

```json
POST /integrations/nodes/test
{
  "type": "smtp.sendMail",
  "config": { … },              // optional
  "connectionId": "…",          // optional
  "input":   { "INPUT": [ … ] },  // stands in for input.*
  "trigger": { … },             // stands in for trigger.*
  "nodes":   { "<nodeId>": { "<PORT>": … } },
  "timeoutMs": 30000
}
```

A node that fails answers **200** with `status: "FAILED"`. Only a malformed
request is a 400. It writes nothing to the execution history.

## Connections

| | |
| --- | --- |
| `GET /connections?integrationType=smtp` | |
| `POST /connections` | `{ integrationType, name, config }` |
| `GET /connections/:id` | |
| `PUT /connections/:id` | `{ name?, config? }` — config is **merged** |
| `DELETE /connections/:id` | |

`config` never comes back. The response carries `configuredFields` — the key
names — instead.

## Workflows

| | |
| --- | --- |
| `GET /workflows` | |
| `POST /workflows` | `{ name, description?, enabled? }` |
| `GET /workflows/:id` | |
| `PUT /workflows/:id` | |
| `DELETE /workflows/:id` | |

## Versions

| | |
| --- | --- |
| `GET /workflows/:id/versions` | |
| `GET /workflows/:id/versions/:versionId` | |
| `POST /workflows/:id/versions` | body **is** the definition: `{ nodes, edges }` |
| `PUT /workflows/:id/versions/:versionId` | drafts only |
| `POST /workflows/:id/versions/:versionId/publish` | archives the previous published version |

## Running

| | |
| --- | --- |
| `POST /workflows/:id/run?triggerNodeId=…` | runs the **published** version; 400 if the workflow is disabled |
| `POST /workflows/:id/versions/:versionId/test?triggerNodeId=…` | runs **any** version; runs even when disabled |
| `POST /workflows/:id/versions/:versionId/validate?runnable=true` | |
| `GET /workflows/:id/triggers` | what each trigger of the published version is doing |

The body of `/run` and `/test` becomes the execution input, and reaches the
trigger node as `context.executionInput`. An omitted body arrives as `{}`.

### Validate is the one endpoint where failure is the answer

It always returns **200**, with `{ valid, runnable, issues }`, so an editor can
ask on every keystroke rather than only when a save is rejected. The body is
optional and is the definition you are *holding* — usually not what is stored.

## Executions

| | |
| --- | --- |
| `GET /workflows/:id/executions` | the **whole** history for one workflow, no query parameters |
| `GET /workflows/:id/executions/:executionId` | the run, with a `nodes` array |
| `POST /workflows/:id/executions/:executionId/cancel` | |
| `GET /executions` | across workflows, **capped** |

`GET /executions` takes `status`, `workflowId`, `isTest` and `limit` (default
100, max 500) and applies them in SQL. `isTest` is compared as the string
`"true"` or `"false"` — a query parameter always is, and `?isTest=false` would
otherwise be truthy and mean the opposite of what it says. It joins the
workflow's name in, so a list does not need a request per row.

## Webhooks

| | |
| --- | --- |
| `ALL /webhooks/:workflowId/:nodeId` | owned by `http-nodes`, not by the core |
| `POST /webhooks/github/:workflowId/:nodeId` | signed, owned by `github-nodes` |

Both answer **400** when the workflow is disabled: the webhook holds nothing,
so the route simply stops accepting.

## Errors

Two shapes, and both are worth rendering.

**Workflow validation** reports every problem at once:

```json
{
  "statusCode": 400,
  "message": "Workflow validation failed with 2 issues",
  "issues": [
    { "code": "INCOMPATIBLE_PORTS", "edgeId": "e3", "message": "…" },
    { "code": "CONNECTION_REQUIRED", "nodeId": "send", "message": "…" }
  ]
}
```

**Body validation** (zod) reports per field:

```json
{
  "statusCode": 400,
  "message": "Invalid request body",
  "errors": [ { "path": ["config", "host"], "message": "…" } ]
}
```

[Every validation code →](/reference/validation-issues)
