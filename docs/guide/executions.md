# Executions

Every run is a row, and every node run is a row. Nothing is swallowed.

```json
{
  "id": "17bafb23-…",
  "workflowId": "5fc50487-…",
  "workflowVersionId": "671ec7f1-…",
  "status": "COMPLETED",
  "triggerNodeId": "start",
  "isTest": true,
  "input": { "name": "Ada" },
  "output": { "out": {} },
  "error": null,
  "runnerId": "107c55e0-…",
  "recoveryAttempts": 0,
  "heartbeatAt": "2026-08-28T19:00:28.773Z",
  "startedAt":   "2026-08-28T19:00:28.773Z",
  "completedAt": "2026-08-28T19:00:28.784Z"
}
```

An execution names the **version** it ran, not just the workflow — which is why
versions are never edited in place once they have run.

`RUNNING` · `COMPLETED` · `FAILED` · `CANCELLED`.

## Node runs

`GET /workflows/:id/executions/:executionId` returns the run with a `nodes`
array:

```json
{
  "nodeId": "greet",
  "nodeType": "logic.transform",
  "branch": "",
  "attempt": 1,
  "status": "COMPLETED",
  "input":  { "INPUT":  { "name": "Ada" } },
  "output": { "OUTPUT": { "greeting": "Hello Ada" } }
}
```

Inputs and outputs are keyed by **port id** — the same thing an
[expression](/guide/expressions) addresses.

Three things are worth knowing when reading the list:

| | |
| --- | --- |
| `attempt > 1` | a retry |
| `branch` non-empty | ran inside a `logic.fanOut`, once per item — shown as `item 0`, `item 1` |
| absent entirely | **skipped**. A skipped node leaves no row at all, so it is missing rather than listed. |

Rows are unique on `(executionId, nodeId, branch, attempt)`, so a run can list
the same node many times. Without the branch badge those rows would be
indistinguishable.

## Interrupted runs

A `RUNNING` row whose `heartbeatAt` is older than 60 seconds was **interrupted**
— the process holding it died. It is shown as such, because it otherwise looks
like a slow run.

Interrupted work is *resumed* rather than restarted: the completed node runs
are already recorded, so recovery picks up where the record ends.
`recoveryAttempts` counts how often that has happened to one execution.

## Two lists, filtered differently

| | |
| --- | --- |
| `GET /workflows/:id/executions` | the **whole** history for one workflow, no query parameters |
| `GET /executions` | across workflows, **capped** (default 100, max 500) |

The cap is why `/executions` takes `status`, `workflowId` and `isTest` as query
parameters and applies them in SQL. Narrowing a capped response on the client
would filter an arbitrary slice of history, and "show me every failure" has to
mean every failure.

Time windows and text search stay client-side in the editor, because they only
ever narrow what is already on screen.

::: tip A time filter stores the instant it was chosen
Not a relative window evaluated at render — reading the clock during render
leaves the cutoff frozen at whenever the memo last ran.
:::

## Cancelling

```bash
POST /workflows/:id/executions/:executionId/cancel
```

## Test runs are real runs

A run started from the editor's **Test** button, or from
`POST …/versions/:versionId/test`, calls real connections, costs whatever they
cost, and lands in the history like any other — marked `isTest`. Both lists
badge it and offer "Hide test runs".

The one thing that leaves no trace is
[testing a single node](/guide/testing#testing-one-node): a node probed alone is
not a run of a workflow, so it gets no rows at all.
