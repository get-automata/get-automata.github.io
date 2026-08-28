# Validation issues

Every issue carries a `code`, a human `message`, and whichever of `nodeId`,
`edgeId` and `portId` apply. The validator collects **all** of them rather than
stopping at the first.

The **When** column matters: `save` issues fail a draft too, `publish` ones are
only asked of a version being published, because they are all true of a graph
that is simply half-built.

## Structure

| Code | When | |
| --- | --- | --- |
| `INVALID_DEFINITION` | save | not a graph at all — no `nodes`, no `edges`, wrong shape |
| `DUPLICATE_NODE` | save | two nodes with one id |
| `DUPLICATE_EDGE` | save | two edges with one id |
| `UNKNOWN_NODE_TYPE` | save | no such type is registered. An old version naming a type since renamed lands here |
| `NODE_NOT_FOUND` | save | an edge names a node that is not in the graph |
| `PORT_NOT_FOUND` | save | an edge names a port the node does not have — often after a config change removed it |
| `CYCLE` | save | the graph is not acyclic |

## Wiring

| Code | When | |
| --- | --- | --- |
| `INCOMPATIBLE_PORTS` | save | the source could never produce what the target accepts — an object wired into a port wanting a string |
| `MULTIPLE_INPUT_CONNECTIONS` | save | two edges into a `VALUE` port. Collection ports accept many; that is the difference |
| `REQUIRED_INPUT_NOT_CONNECTED` | publish | a required port with nothing feeding it |
| `NO_START_NODE` | publish | nothing has zero inputs, so nothing can begin |
| `NO_TRIGGER` | publish | there is a start node but none of them is a trigger, so nothing can ever *start* this workflow |
| `UNREACHABLE_NODE` | publish | a node no start node reaches |

`INCOMPATIBLE_PORTS` is a save-time error because the executor would otherwise
report it mid-run, having already done all the work upstream of it. The editor
refuses such a connection while you are dragging it, using a
[deliberate duplicate](/guide/validation#ports-are-checked-not-just-names) of
this rule.

## Config and connections

| Code | When | |
| --- | --- | --- |
| `INVALID_NODE_CONFIG` | both | config does not match the node's schema. On a **draft**, values that are simply *unset* are excused — only a value that is set and wrong is reported |
| `CONNECTION_REQUIRED` | publish | the node type declares `requiresConnection` and none was given |
| `CONNECTION_NOT_FOUND` | save | `connectionId` points at nothing |
| `CONNECTION_TYPE_MISMATCH` | save | it points at a connection of another integration |

The last two are structural because they are **wrong** rather than absent, and
that is a mistake at any stage. Absence is what drafts are for.

A connection can be deleted after a workflow is published, so the executor
checks again at run time.

## Expressions

| Code | When | |
| --- | --- | --- |
| `INVALID_EXPRESSION` | save | a root that is not `input`, `trigger` or `nodes`; a reference to a node not in the graph; or a reference to a node that is **not upstream** |
| `UNKNOWN_FIELD` | publish | the expression reads a field the schema at that path does not have |

`UNKNOWN_FIELD` is reported **only when the shape is closed and the field is
definitely absent**. Most ports are `unknown` on purpose, and a schema that
says nothing is not evidence of a mistake.

## Fan-out scopes

All of these are `INVALID_FAN_SCOPE`, with the reason in `details`:

| Reason | |
| --- | --- |
| `NO_FAN_IN` | a fan-out with no fan-in downstream of it |
| `AMBIGUOUS_FAN_IN` | it reaches more than one, so where its branches collect is undecided |
| `UNMATCHED_FAN_IN` | a fan-in with no fan-out feeding it |
| `NESTED_FAN_OUT` | a fan-out inside another's scope. Not supported yet |
| `EDGE_INTO_SCOPE` | an edge from outside into a node that runs once per item |
| `EDGE_OUT_OF_SCOPE` | an edge from inside the scope to anything but the matching fan-in |

The messages say what is wrong in the terms you wrote it in, and the two edge
ones point at the fix: **read across the boundary with an expression**,
`nodes.<id>.<port>`, rather than with an edge.

## Asking

```bash
POST /workflows/:id/versions/:versionId/validate
POST /workflows/:id/versions/:versionId/validate?runnable=true
```

Always 200, with `{ valid, runnable, issues }`. The body is optional and is the
definition you are holding.
