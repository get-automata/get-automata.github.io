# Debug

Two nodes for building and trying things out. Neither needs a connection.

## Nodes

### Manual Trigger {#debug-manualtrigger}

<NodeDetail type="debug.manualTrigger" />

A trigger that holds nothing: it is `ON_DEMAND`, and a run happens when you
ask for one — `POST /workflows/:id/run`, or the editor's **Test** button.

Its `OUTPUT` is whatever the run was started with, so it is the trigger to
reach for while a graph is still being drawn: the payload is whatever you put
in the box.

### Log {#debug-log}

<NodeDetail type="debug.log" />

Writes to the **worker console** — the terminal running the server — not to the
execution record. Nothing about it appears in the run history, which is what
makes it a debugging tool rather than an auditing one.

`prefix` tells one log node from another. `message` replaces the incoming
value rather than labelling it.

