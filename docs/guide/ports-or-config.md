# Ports or config

The rule that shapes every node in Automata:

> **A port means *wait*. Config means *know*.**

If a node has to wait for a value to arrive, or accumulate several, that is a
port. If it merely needs to *know* a value, that is config — and config can
hold an [expression](/guide/expressions), so it still varies per run.

A port has to earn its place by **synchronisation** or **accumulation**.
Nothing else.

## Why it is not the obvious design

The obvious design gives `smtp.sendMail` a port per field: `TO`, `SUBJECT`,
`BODY`, `HTML`, `CC`. It reads well on a whiteboard and falls apart in use.

**Five ports means five edges to draw** for a node whose five values usually
come from the same place — and a node with a required port that nothing feeds
is a graph that will not publish, so the shortcut is not available.

**A required port starved by a dead branch fails the run.** That is the trap
`openai.llm`'s old `SYSTEM` port fell into: put the system prompt behind a
`logic.if`, take the other branch, and the model call did not skip — it failed,
because a required input never arrived.

**And it says something untrue.** A subject line is not something the node
waits for. It is something it knows.

## What is left: one control port

Most effectful nodes therefore have a single input, `INPUT`, that carries
**order rather than data**:

```
schema: z.unknown()
mode:   'COLLECTION'
required: false
```

Three properties, each load-bearing:

- **`COLLECTION`**, so several predecessors can converge on it. A `VALUE` port
  would reject the second edge with `MULTIPLE_INPUT_CONNECTIONS`.
- **Not required**, so a branch that dies leaves this node *skipped* rather
  than failed.
- **`unknown`**, so anything may connect to it.

It exists because "post to Slack once the database write succeeded" had no way
to be said otherwise: an edge has to land on a real input, so "after the query"
meant wiring `ROWS` into a port that wants a string — which the compatibility
check refuses — or inserting a `logic.transform` that existed purely as a
spacer.

Its presence also stops an all-config node being treated as a start node, which
is what makes one placeable in a graph at all.

Whatever arrived is readable as `input.INPUT[0]` — an array, because the port
is a collection — but normally nothing reads it.

::: info Wait for, not require
If a node has another input that *does* arrive, an `INPUT` whose branch died
will not hold it back: every incoming edge has resolved, one of them as dead.
Only when **every** edge into a node is dead does the node skip. To make
something conditional on a branch being taken, feed its data port.
:::

## Where ports do earn their place

| Node | Port | Why |
| --- | --- | --- |
| `logic.fanOut` | `ITEMS` (required) | the collection it splits — there is nothing to do without it |
| `logic.fanIn` | `ITEM` | accumulates one value per branch |
| `logic.merge` | one per named source | waits for all of them, which is the whole node |
| `logic.if` / `logic.switch` | `INPUT` | the value being tested, and the value each branch forwards |
| `http.request` | `BODY` | genuinely a value from elsewhere |

## What this means when you write a node

Ask of every value: *does the node have to wait for it?*

- Yes, or it must collect several → a port.
- No → config, and mark it `expressible()` if it should vary per run.

And do not mark a field `expressible()` if `getPorts` reads it. Ports are
resolved at design time, at save time, and once per run before any node has
produced anything — an expression there can never be evaluated.

[Writing a node →](/extend/node)
