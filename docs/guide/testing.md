# Testing a workflow

Two ways to try something without waiting for a trigger, and they answer
different questions.

## Testing a version

```bash
POST /workflows/:id/versions/:versionId/test
{ "name": "Ada" }                      # stands in for the trigger payload
```

Runs **any** version — including a draft, which `/run` cannot reach — skipping
the trigger's own mechanism. The body is the payload the trigger would have
delivered, and is optional; an omitted body arrives as `{}`.

`?triggerNodeId=…` picks which trigger the data enters through, for a graph
with more than one.

In the editor this is the **Test** button. Three things about it are worth
knowing:

**It runs what the server has stored, not what is on screen.** When the editor
is dirty the panel says so and saves first — and a rejected save stops the run
rather than quietly testing the previous graph.

**A test run is a real run.** It calls real connections and costs whatever they
cost, and it lands in `workflow_executions` marked `isTest`.

**It works on a disabled workflow.** That is the one deliberate exception to
the enabled check: every other entry point is a way the *world* starts a
workflow, while this is the author pressing Test on a version they have open.
Refusing it would leave a switched-off workflow untestable, which is exactly
when you most want to try one.

## Testing one node

```bash
POST /integrations/nodes/test
{
  "type": "logic.transform",
  "config": { "value": { "greeting": "Hello {{ trigger.name }}" } },
  "connectionId": "…",           # if the type needs one
  "trigger": { "name": "Ada" },  # stands in for trigger.*
  "input":   { "INPUT": [ … ] },   # stands in for input.*
  "nodes":   { "<nodeId>": { "OUTPUT": … } }  # stands in for nodes.*
}
```

Runs a single node against values you supply, taking its config **in the body**
rather than from a stored version — so a change can be tried before it is
saved.

The response carries the outputs, the duration, and the **resolved config**:
the config after expressions and zod defaults, which is what answers "what did
my expression actually become" when a result surprises you.

A node that fails answers **200** with `status: "FAILED"`. The failure is the
result being asked for — the same reason
[validate](/guide/validation#asking-without-saving) returns 200 for an invalid
graph — and only a malformed *request* is a 400.

::: danger It really runs
The mail is sent. The model is billed. The row is inserted. There is no useful
dry mode of "what would this node return", so there isn't one.

Nothing about it is written to the execution history either — a node probed
alone is not a run of a workflow — so the only record is the response.
:::

### In the editor

**Test node**, beside the type pill in the node editor. It asks for the three
things an expression can read, and **seeds every box from the schemas it
already has**, so you edit values instead of inventing structure:

| Box | Stands in for | Seeded from |
| --- | --- | --- |
| Config | — | the node's current config, editable |
| Trigger payload | `trigger.*` | the trigger's output schema |
| Inputs | `input.*` | each input port, resolved off the graph. A collection port gets a one-element array, since that is what `input.INPUT[0]` reads. |
| Output of *«node»* | `nodes.<id>.*` | one box per node the config actually names |

Only the *referenced* nodes get a box. Asking for every upstream node's output
would be asking for a lot of JSON that nothing reads.

The samples are deliberately empty — `""` and `0`, never "John Doe". Made-up
content that looks real is content someone will fail to replace before it
reaches a live connection.

## Running the published version

```bash
POST /workflows/:id/run
{ … }                        # becomes the execution input
```

Runs the **published** version. Refused with a 400 if the workflow is disabled.
There is no UI for it yet.
