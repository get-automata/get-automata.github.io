# Your first workflow

Three nodes, no credentials, nothing to install beyond the two servers. It
takes a payload, builds a greeting from it, and writes the result to the
console.

```
┌───────────────┐     ┌───────────────┐     ┌───────────────┐
│ Manual        │────▶│ Transform     │────▶│ Log           │
│ trigger       │     │               │     │               │
└───────────────┘     └───────────────┘     └───────────────┘
   trigger.name        "Hello {{ … }}"        worker console
```

## In the editor

1. **`/workflows` → New workflow.** A workflow is just a name and a switch; the
   graph lives in a version.
2. **Create a version.** It opens empty, as a `DRAFT`. Empty is allowed — the
   server only demands a runnable graph when a version is *published*.
3. **Drag in `debug.manualTrigger`**, from the Debug group in the sidebar. It
   is a trigger, so it has no inputs: this is where data enters.
4. **Drag in `logic.transform`** and wire the trigger's `OUTPUT` to its
   `INPUT`. In its `value` field, switch on the `fx` toggle and write:

   ```json
   { "greeting": "Hello {{ trigger.name }}" }
   ```

   As you type `trigger.`, the field offers what the trigger emits. Under the
   field, a trail reads the finished expression back in the words of the graph.
5. **Drag in `debug.log`** and wire `OUTPUT` → `INPUT`. Set `prefix` to
   anything.
6. **Save**, then press **Test**, with `{"name": "Ada"}` as the payload.

The server console prints `[docs] { greeting: 'Hello Ada' }`, and the run
appears under **Executions**, badged as a test.

## The same thing over HTTP

Everything the editor does is a request you can make yourself.

**Create the workflow.** The response carries the id everything else is
addressed by:

```bash
curl -X POST localhost:1337/workflows \
  -H 'content-type: application/json' \
  -d '{"name": "hello"}'
```

```json
{
  "id": "5fc50487-566f-4d18-8a78-5790c816fad5",
  "name": "hello",
  "description": null,
  "publishedVersionId": null,
  "enabled": true
}
```

**Add a version.** The body *is* the definition — nodes and edges, nothing
wrapping them:

```bash
curl -X POST localhost:1337/workflows/$WORKFLOW/versions \
  -H 'content-type: application/json' \
  -d '{
    "nodes": [
      { "id": "start", "type": "debug.manualTrigger",
        "position": { "x": 0, "y": 0 }, "config": {} },

      { "id": "greet", "type": "logic.transform",
        "position": { "x": 240, "y": 0 },
        "config": { "value": { "greeting": "Hello {{ trigger.name }}" } } },

      { "id": "out", "type": "debug.log",
        "position": { "x": 480, "y": 0 },
        "config": { "prefix": "docs" } }
    ],
    "edges": [
      { "id": "e1", "sourceNodeId": "start", "sourcePortId": "OUTPUT",
        "targetNodeId": "greet", "targetPortId": "INPUT" },
      { "id": "e2", "sourceNodeId": "greet", "sourcePortId": "OUTPUT",
        "targetNodeId": "out",   "targetPortId": "INPUT" }
    ]
  }'
```

It comes back as `{ "id": …, "status": "DRAFT", "version": 1, "definition": … }`.

::: tip Every edge names four things
A node id and a **port** id at each end. Ports are how a schema gets checked,
so an edge that named only its nodes could not be validated — which is why
there is no shorthand for one.
:::

**Run it**, without publishing and without waiting for a trigger:

```bash
curl -X POST localhost:1337/workflows/$WORKFLOW/versions/$VERSION/test \
  -H 'content-type: application/json' \
  -d '{"name": "Ada"}'
```

The response is the execution, the moment it started:

```json
{
  "id": "17bafb23-…",
  "status": "RUNNING",
  "triggerNodeId": "start",
  "isTest": true,
  "input": { "name": "Ada" },
  "startedAt": "2026-08-28T19:00:28.773Z"
}
```

**Read what happened.** `GET /workflows/:id/executions/:executionId` returns the
run with a row per node:

```json
{
  "nodeId": "greet",
  "nodeType": "logic.transform",
  "attempt": 1,
  "branch": "",
  "status": "COMPLETED",
  "input":  { "INPUT":  { "name": "Ada" } },
  "output": { "OUTPUT": { "greeting": "Hello Ada" } }
}
```

Inputs and outputs are keyed by **port id**, which is the same thing an
expression addresses: `nodes.greet.OUTPUT.greeting`.

## Making it real

The workflow above runs only when asked. To have it start on its own, swap
`debug.manualTrigger` for something that fires — [`time.interval`](/integrations/time#time-interval),
[`http.webhook`](/integrations/http#http-webhook), [`imap.onNewEmail`](/integrations/imap#imap-onnewemail) —
and **publish** the version:

```bash
curl -X POST localhost:1337/workflows/$WORKFLOW/versions/$VERSION/publish
```

Publishing is what makes triggers live, and it is where the stricter half of
[validation](/guide/validation) applies: a published version needs an entry
point, every required port wired, and every connection-bearing node given one.

## Next

- [Workflows and versions](/guide/workflows) — what publishing does
- [Ports or config](/guide/ports-or-config) — why most nodes have one input
- [Expressions](/guide/expressions) — the <code v-pre>{{ … }}</code> above, properly
