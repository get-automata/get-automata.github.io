# Logic

The nodes that join everything else together: branching, filtering, merging,
fan-out, loops, reshaping. None of them talks to anything outside the process,
so none needs a connection.

This is where a graph gets its shape. Nine node types, and the two most used
are the two least exciting: `logic.transform` builds a value, and
`logic.if` picks a branch.

## Nodes

### If {#logic-if}

<NodeDetail type="logic.if" />

The value forwarded down the taken branch is the value that arrived — the node
does not reshape anything.

**The branch not taken is skipped**, along with everything downstream of it. A
node whose every incoming edge is dead skips too, which is how a whole arm of a
graph switches off. A node with one dead edge and one live one still runs; see
[ports or config](/guide/ports-or-config).

Leave `condition.field` empty to test the incoming value itself, which is what
a plain string or number needs.

### Switch {#logic-switch}

<NodeDetail type="logic.switch" />

::: info Its output ports come from its config
The table above shows the node with **empty config**: one `DEFAULT` port and
nothing else. Each entry in `cases` adds an output port named after it, so
editing the cases changes the handles on the canvas.
:::

`DEFAULT` is always present. Without a way out for an unmatched value the node
would silently swallow it.

Cases are tested **in order**, and the first match wins.

### Transform {#logic-transform}

<NodeDetail type="logic.transform" />

The workhorse. `value` is a shape, and expressions are resolved anywhere
inside it — nested objects, arrays, strings — so this is a full mapping
language on its own. A literal passes through untouched.

```json
{
  "value": {
    "to":      { "$expr": "trigger.from.address" },
    "subject": "Re: {{ trigger.subject }}",
    "tags":    ["support", { "$expr": "nodes.classify.OUTPUT.label" }]
  }
}
```

**Its output schema is derived from its config**, which is why completion goes
deep downstream of one: the editor knows the result has `to`, `subject` and
`tags` before the workflow has ever run.

### Inject {#logic-inject}

<NodeDetail type="logic.inject" />

A constant. No inputs, so it is a **start node** — but not a trigger: it cannot
make a run happen, it only sits at the top of one. A graph of nothing but
`logic.inject` will not publish, because there is nothing to start it.

Useful for wiring a fixed list into a `logic.fanOut`, or a fixed payload into
something being tried out.

### Fan Out {#logic-fanout}

<NodeDetail type="logic.fanOut" />

Everything between this node and its matching `logic.fanIn` runs **once per
item** of `ITEMS`.

Node runs inside the scope carry a non-empty `branch`, shown in the execution
list as `item 0`, `item 1`.

Four things the validator insists on, each with its own message:

- every fan-out has a fan-in downstream of it (`NO_FAN_IN`);
- it reaches exactly **one** (`AMBIGUOUS_FAN_IN`) — otherwise where the
  branches collect is undecided;
- fan-outs do not nest (`NESTED_FAN_OUT`), not yet;
- no edge crosses the boundary in either direction (`EDGE_INTO_SCOPE`,
  `EDGE_OUT_OF_SCOPE`). To read something from outside the scope, use an
  expression — `nodes.<id>.<port>` — rather than an edge.

::: warning Items run sequentially
Fan-out is about *shape*, not concurrency. Ten items is ten runs of the scope,
one after another.
:::

### Fan In {#logic-fanin}

<NodeDetail type="logic.fanIn" />

Collects every branch of the matching `logic.fanOut` back into one list, and
ends the scope. Fan-out depth returns to what it was.

### Filter {#logic-filter}

<NodeDetail type="logic.filter" />

**Both ports always emit.** `KEPT` and `DROPPED` each carry an array, empty
if nothing fell that way — so neither branch is ever *skipped*, and a node
downstream of `DROPPED` runs even when nothing was dropped.

That is the difference between this and `logic.if`: `if` picks a branch and
kills the other, `filter` splits a collection and keeps both halves alive.

### Merge {#logic-merge}

<NodeDetail type="logic.merge" />

::: info Its input ports come from its config
The table above shows the node with **empty config**: no inputs at all. Each
name in `sources` adds one **required** input port, so a merge only starts
existing once you have told it what it is waiting for.
:::

Required is the point — this is the node that *waits*. Every source must
arrive before it emits.

`strategy` decides the shape of `MERGED`: `named` keys each value by its
source, `combined` shallow-merges them into one object.

### Loop {#logic-loop}

<NodeDetail type="logic.loop" />

A `logic.fanOut` whose collection is a count. Everything up to the matching
`logic.fanIn` runs `times` times, and `INDEX` carries the iteration number.

`times` is bounded at 10,000 — checked when the config is parsed and again
when the node runs, because a config that was valid when it was saved can be
reached through an expression that was not.

Its input is the ordinary [control port](/guide/ports-or-config#what-is-left-one-control-port):
a loop needs to know *when* to start, not what to start with.

