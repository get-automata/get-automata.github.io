# Expressions

Config values that are computed per run rather than fixed when the workflow was
written.

```json
{ "subject": "Re: {{ trigger.subject }}" }
{ "to":      { "$expr": "trigger.from.address" } }
```

## Two forms, because they solve different problems

| | |
| --- | --- |
| `{ "$expr": "…" }` | replaces the **whole value**. The only form that can produce a number, a boolean, an object or an array. |
| <code v-pre>"Bearer {{ … }}"</code> | **interpolation**. Always produces a string, but can weave a value into a larger one — which is what URLs, routing keys, headers and mail bodies need. |

In the editor, a field that accepts an expression carries an `fx` toggle: on,
you edit the object form in a monospace input; off, the field falls back to its
schema's default. The mode is derived from the value, never held in state, so
switching nodes carries nothing stale.

Fields marked <span class="schema-fx">fx</span> in this site's
[integration tables](/integrations/) are the ones that accept them.

## They are path lookups, never code

There is no operator, no call syntax, no `eval` — an expression can express a
lookup and nothing else.

That is a security property, not a simplification. A workflow definition is
user data that runs in-process with connection credentials in scope. An
evaluator that could express anything more would be a remote-code-execution
hole with a nice UI.

Everything the evaluator can see is passed in by the caller. It reaches for
nothing ambient: no environment, no filesystem, no globals.

## Three roots

| Root | |
| --- | --- |
| `input.<PORT>` | what arrived on this node's input ports, keyed by **port id** |
| `trigger` | the payload the run was started with |
| `nodes.<nodeId>.<PORT>` | the output of a node that has already completed |

```
input.BODY.items[0].id
trigger.from.address
nodes.7f3c9a11-….RESPONSE.text
```

Bracket indexing works, so `input.INPUT[0]` reads the first value that arrived
on a collection port — which is how a control port's payload is read on the
rare occasion anyone wants it.

There is no fourth root. Offering one would be offering a save error.

### `nodes.<id>` is a real dependency

Referencing another node's output makes the executor fetch that node's result
first, and makes the validator refuse the reference unless the node is
**upstream** of this one. Reading sideways is a race, so it is not allowed.

It is a dependency but not an edge, which is why the canvas draws it as a
[dashed line](/guide/nodes-and-ports#three-kinds-of-line).

::: warning A node id is a UUID
Nobody types one. The editor's completion offers upstream nodes **by name** and
inserts the id, and an `ExpressionTrail` under the field reads the finished
expression back in the words of the graph —
`Draft the reply › Response › text  string`. Without that, a correct
expression is an unreadable one.
:::

## Completion, and how deep it goes

As you type, the field offers what can follow. The offers come from the same
schemas the ports carry, so they go as deep as the schemas do:

- `trigger.` offers the trigger node's output shape;
- `input.` follows the incoming edge to what the source actually **emits**,
  because a port declares what it *accepts* and many accept `unknown`;
- `nodes.` offers only upstream nodes, by name.

An optional field is `anyOf: [T, null]` in JSON Schema, and completion sees
through it — `trigger.from.address` is exactly the expression a mail workflow
wants, and it is optional all the way down.

**Making a node's `getPorts` describe its output is what deepens completion**,
not editor code. When `logic.transform` learned to derive its output shape from
its config, every expression downstream of one got deeper for free.

## When they are checked

Three times, and each catches something the others cannot:

1. **As you type.** The trail reports a reference to a node that is not
   upstream, a key the schema does not have, or a root that is not a scope. A
   schema with no declared properties is not a mismatch — most ports are
   `unknown` on purpose — so the walk goes quiet rather than complaining.
2. **On save.** `collectExpressions` walks the whole config and the validator
   checks every reference, so a typo is a save-time error rather than a
   run-time surprise. The issue code is `INVALID_EXPRESSION`.
3. **At run time.** A bad expression raises, and the executor maps it to a
   **non-retryable** failure — a second attempt cannot fix a typo.

## Where they are not allowed

A field that `getPorts` reads cannot be expressible. Ports are resolved at
design time, at save time, and once per run before any node has produced
anything, so an expression there could never be evaluated.

That is why `logic.switch`'s case names and `logic.merge`'s source names are
plain config: they *are* the ports.
