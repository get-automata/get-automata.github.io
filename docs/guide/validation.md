# Validation

The server validates **every** version it stores. What it asks depends on what
you are doing with it.

| | Asks | Fails a… |
| --- | --- | --- |
| **Saving** | is this graph *structurally sound*? | save |
| **Publishing** | can this graph actually *run*? | publish |

## Why two questions

A draft is the normal state of something being drawn. Seventeen of the
registered node types have either a required config field with no default or a
`requiresConnection`, so asking the publish question on save would mean that
dragging one node onto the canvas made the whole version unsaveable until that
node was finished. You could not park work in progress, which is what drafts
are for.

**A node that is merely unfinished is not a malformed graph.**

What stays structural is what is **wrong** rather than *absent*: a
`connectionId` pointing at nothing, or at another integration, is a mistake at
any stage. So is a config value that is set and has the wrong type — only
values that are simply not there yet are excused on a draft.

## Everything at once

The validator collects every problem rather than stopping at the first, so the
editor can show them all:

```json
{
  "statusCode": 400,
  "message": "Workflow validation failed with 2 issues",
  "issues": [
    { "code": "INCOMPATIBLE_PORTS", "edgeId": "e3",
      "message": "…" },
    { "code": "CONNECTION_REQUIRED", "nodeId": "send",
      "message": "…" }
  ]
}
```

Each issue carries a `code`, a human `message`, and whichever of `nodeId`,
`edgeId` and `portId` apply.

[Every code, and what it means →](/reference/validation-issues)

## Asking without saving

```bash
POST /workflows/:id/versions/:versionId/validate
POST /workflows/:id/versions/:versionId/validate?runnable=true
```

This is the one endpoint where **failure is the answer**: it always returns
200 with `{ valid, runnable, issues }`, so an editor can ask on every keystroke
rather than only when a save is rejected.

The body is optional and is the definition you are *holding* — usually not
what is stored. Without one, the stored version is checked.

## In the editor

The editor debounces on the graph's signature and posts the **unsaved**
definition. It asks the save question, not the publish one: the publish-only
issues are all true of a graph that is simply half-built, so showing them would
mean showing errors for the normal state of editing.

Three rules keep it out of the way:

- it never blocks anything;
- a check in flight leaves the previous answer on screen;
- a check that **fails to reach the server** reports nothing, rather than
  claiming the graph is broken.

The count appears in the header, and the problems in an **amber** strip that is
deliberately not the red error panel below it. The red one reports a save the
server *rejected*; this is commentary on something still being built, so it
cannot be dismissed — there is nothing to acknowledge, it simply stops being
true.

## Ports are checked, not just names

`INCOMPATIBLE_PORTS` is reported when an edge's source could never produce what
its target accepts — an object wired into a port wanting a string. It is a
save-time error because the executor would otherwise report it mid-run, having
already done all the work upstream of it.

The editor refuses such a connection while you are dragging it, using the same
rule. That rule is a **deliberate duplicate** of the server's, in a separate
repository with nothing to share through: both read JSON Schema so they can
agree, and changing one without the other makes the canvas offer edges the save
rejects.
