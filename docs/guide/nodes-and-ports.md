# Nodes, ports and edges

A node is one unit of work: send this mail, run this query, branch on this
condition. It has a **type** (`smtp.sendMail`), **config**, and — when its
integration needs credentials — a **connection**.

```json
{
  "id": "greet",
  "type": "logic.transform",
  "name": "Build the greeting",
  "position": { "x": 240, "y": 0 },
  "config": { "value": { "greeting": "Hello {{ trigger.name }}" } }
}
```

`name` and `description` are optional and describe *this placement*; the node
type's own name and description say what the type does everywhere it is used.
The editor shows the type's as placeholder text, so a blank field visibly means
"use the type's".

`position` is required by the type but never validated — versions written
before the editor existed have nodes without one, and they still open.

## Ports

A node declares its inputs and outputs **from its own config**, which is why
`logic.switch` grows an output port per case and `logic.merge` grows an input
per source. Ports are not a fixed property of the type.

Every port has an id, a name, and a **schema**:

| | |
| --- | --- |
| `required` | the run fails if nothing is wired to it |
| `mode: 'COLLECTION'` | several edges may converge; the values accumulate into an array |
| `mode: 'VALUE'` (default) | at most one edge, or `MULTIPLE_INPUT_CONNECTIONS` |

### They are resolved per graph, not per type

A port's *schema* depends on what reaches it. The server resolves the whole
graph in topological order, so a `logic.if` forwards the shape it was handed
instead of answering `unknown`, and a `logic.transform` derives its output from
its own config.

That is why the editor asks for ports with a request carrying **the nodes and
the edges**:

```bash
POST /integrations/nodes/ports
{
  "nodes": [ { "id": "greet", "type": "logic.transform", "config": { … } } ],
  "edges": [ { "sourceNodeId": …, "sourcePortId": …,
               "targetNodeId": …, "targetPortId": … } ]
}
```

Rewiring changes the answer. So does editing config. Sending no edges is a
legitimate question — "what does this node look like on its own" — and gets
`unknown` where a schema would have needed the graph.

::: tip A node that cannot tell must say `unknown`
Never a guess. The editor stops offering completions rather than offering wrong
ones, because a wrong answer costs more than a missing one.
:::

## Edges

An edge names four things — a node and a **port** at each end:

```json
{
  "id": "e1",
  "sourceNodeId": "greet", "sourcePortId": "OUTPUT",
  "targetNodeId": "out",   "targetPortId": "INPUT"
}
```

There is no shorthand that omits the ports. Ports are how a schema gets
checked, and the check is the point: the editor refuses a connection whose ends
could never fit while you are dragging it, rather than letting it save cleanly
and fail mid-run.

## Three kinds of line

An edge is not the only way one node depends on another. `nodes.<id>.<port>`
inside an expression is a **real dependency** — the executor fetches that
node's output first, and the validator refuses the reference unless the node is
upstream — but it is not an edge. A graph wired that way used to look
disconnected while being anything but.

So the canvas draws three:

| line | meaning |
| --- | --- |
| plain grey | runs after the source, **reads nothing** from it |
| accent, solid, labelled | runs after it **and** reads it |
| accent, dashed, labelled | read, but **not waited for** — an expression reaching past its neighbours |

The label is the config field that did the reading (`body`, `prompt`, or
`body, html` when several read the same port), because with eight config fields
on a node an unlabelled line only says that *something* is read.

The dashed ones are drawn from expressions and **never saved**. That is the one
property of the editor that has to be right: a line the canvas drew must never
become an edge the server stores.

## Fan-out

Two nodes change the fan-out depth rather than just passing values along:

- `logic.fanOut` splits a collection, so everything between it and its matching
  `logic.fanIn` runs **once per item**;
- `logic.fanIn` collects those runs back into one value.

Node runs inside a fan-out carry a non-empty `branch`, shown in the execution
list as `item 0`, `item 1`. Rows are unique on
`(executionId, nodeId, branch, attempt)`, so one run can list the same node many
times.

Scopes must nest properly: an edge crossing into or out of a fan-out scope, a
fan-out inside a fan-out, or a fan-in with no matching fan-out are all
[validation errors](/reference/validation-issues).
