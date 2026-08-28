# Mastra

Agents and workflows on a [Mastra](https://mastra.ai) server. The connection is
a URL; authentication, if the server wants any, is not modelled yet.

## Connection

<ConnectionFields integration="mastra" />

## Nodes

### Agent Generate {#mastra-generate}

<NodeDetail type="mastra.generate" />

`mastra.generate` has no structured-output option — `RESPONSE` is whatever
the agent returned, and `TEXT` is the reply as a string. If you need a shape,
parse it downstream with a `logic.transform`.

### Start Workflow Run {#mastra-startrun}

<NodeDetail type="mastra.startRun" />

Runs a named Mastra workflow and waits for its result. `RUN_ID` is there so a
later node can refer to the run.

