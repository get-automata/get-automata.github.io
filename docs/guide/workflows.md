# Workflows and versions

A **workflow** is a name, a description and a switch. It holds no graph at all.

A **version** holds the graph — the nodes and edges — and has one of three
statuses:

| | |
| --- | --- |
| `DRAFT` | editable. Only drafts can be written to. |
| `PUBLISHED` | the one that runs, and the only one whose triggers are live. At most one per workflow. |
| `ARCHIVED` | was published, isn't now. Kept, because its executions point at it. |

Publishing a version archives the one before it. Nothing is ever edited in
place once it has run.

## Why the split

An execution names the version it ran, not the workflow. Without versions,
looking at last week's failure would show you today's graph and quietly lie
about what happened.

It also means editing is safe: the published graph keeps running while you draw
the next one.

## A draft may be empty

Creating a version with `{"nodes": [], "edges": []}` is allowed, and is what
the editor's **New version** does by default. The server validates every
version it stores, but the check has two halves:

- **saving** asks whether the graph is *structurally sound* — ids unique, types
  known, edges pointing at real ports that could carry each other's values;
- **publishing** additionally asks whether it can *run* — an entry point,
  required ports wired, every node configured and given its connection.

That split is what makes a draft usable. Seventeen of the registered node types
have either a required config field with no default or a `requiresConnection`,
so checking those on save would mean dragging one node onto the canvas made the
whole version unsaveable until that node was finished. A node that is merely
unfinished is not a malformed graph.

[The full issue list →](/reference/validation-issues)

## Enabled, which is not the same as published

`Workflow.enabled` decides whether a workflow may run **at all**, independently
of publishing. A disabled workflow keeps its published version and its history;
it simply does not fire.

It is enforced at each entry point separately, because there are several and
none is upstream of the others:

| | |
| --- | --- |
| `POST /workflows/:id/run` | 400 |
| `ALL /webhooks/:id/:nodeId` | 400 — the route stops accepting |
| cron, interval, queue triggers | **not activated at all** |
| `POST …/versions/:versionId/test` | **runs anyway** |

Not activating beats activating-and-refusing: a live AMQP consumer would take
messages off the broker only to discard them.

The test endpoint is the deliberate exception. The other rows are ways the
*world* starts a workflow; this is the author pressing Test on a version they
have open, and refusing it would leave a switched-off workflow untestable —
which is exactly when you most want to try one. The run is marked `isTest`, so
the history still reads honestly.

## The API

```bash
GET    /workflows
POST   /workflows                       { name, description?, enabled? }
GET    /workflows/:id
PUT    /workflows/:id
DELETE /workflows/:id

GET    /workflows/:id/versions
POST   /workflows/:id/versions          the definition itself
GET    /workflows/:id/versions/:versionId
PUT    /workflows/:id/versions/:versionId
POST   /workflows/:id/versions/:versionId/publish
```

[The whole surface →](/reference/http-api)
