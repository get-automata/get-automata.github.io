# GitHub

Opens issues and comments, and starts workflows from repository events.

## Connection

`baseUrl` points the same nodes at GitHub Enterprise. `webhookSecret` is
what the trigger verifies signatures against — see below.

<ConnectionFields integration="github" />

## Nodes

### On Repository Event {#github-onevent}

<NodeDetail type="github.onEvent" />

The route is **signed**, and separate from the generic webhook:

```
POST /webhooks/github/:workflowId/:nodeId
```

Every delivery carries `X-Hub-Signature-256`, and it is checked against the
connection's `webhookSecret` before anything else happens. Set the same
secret on the repository's webhook.

::: warning An empty secret means unverified
`webhookSecret` defaults to `""`, which is a usable state for local
experiments and the wrong state for anything reachable from the internet — the
URL becomes the only thing standing between a stranger and your workflow.
:::

`event` and `action` narrow what starts a run — `issues` + `opened`
rather than every issue event. `schema` describes the payload, which is what
makes `trigger.*` complete.

### Create Issue {#github-createissue}

<NodeDetail type="github.createIssue" />

`repository` is `owner/name`. `BODY` is a port because an issue body is
normally something a previous node produced — a model's summary, a query's
result — while the title and labels are known when the workflow is written.

### Comment {#github-comment}

<NodeDetail type="github.comment" />

Same shape as `createIssue`: the comment body arrives on a port, everything
identifying *where* it goes is config. `issue` is the number, and it takes an
expression, so commenting on the issue that triggered the run is
<code v-pre>{{ trigger.issue.number }}</code>.

