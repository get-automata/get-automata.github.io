# HTTP

Receive requests through a webhook, and call endpoints. The connection is
**optional**: `http.request` uses one for a base URL and default headers if
you give it one, and works without.

## Connection

Both fields are optional in practice — a connection exists to hold a base URL
and headers you would otherwise repeat on every node.

<ConnectionFields integration="http" />

## Nodes

### Webhook {#http-webhook}

<NodeDetail type="http.webhook" />

The URL is:

```
ALL /webhooks/:workflowId/:nodeId
```

It accepts whatever `method` allows. The route is owned by this integration,
not by the core.

A webhook **holds nothing**, so there is nothing to activate: its trigger state
is `ON_DEMAND`, which means working correctly. When the workflow is disabled
the route stops accepting, with a 400.

`schema` describes the body you expect. Declaring it is what makes
`trigger.*` complete downstream — without it the payload is `unknown` and
completion has nothing to offer.

::: danger The URL is the only secret
There is no authentication in front of a webhook. The two UUIDs are what makes
it hard to guess. If you need a signed webhook, GitHub's
[has one](/integrations/github#github-onevent).
:::

### HTTP Request {#http-request}

<NodeDetail type="http.request" />

`failOnErrorStatus` decides whether a 4xx or 5xx is a failed node or just a
response with an unhappy status. Turning it off is how you branch on the status
yourself.

`BODY` is a genuine input port rather than config, because it is normally a
value from elsewhere — the one place in this integration where something is
waited for.

