# SMTP

Sends email. One node, and it is the clearest example in the codebase of
[ports or config](/guide/ports-or-config): eight config fields and a single
control port.

## Connection

`from` on the connection is the default sender. The node can override it —
but see the warning below before you do.

<ConnectionFields integration="smtp" />

## Nodes

### Send Mail {#smtp-sendmail}

<NodeDetail type="smtp.sendMail" />

Every field is config, and every one of them is expressible. A reply is
written like this:

```json
{
  "to":      { "$expr": "trigger.from.address" },
  "subject": "Re: {{ trigger.subject }}",
  "body":    { "$expr": "nodes.draft.RESPONSE.text" }
}
```

The alternative — a port per field — would mean five edges for five values that
come from the same place, and a required port starved by a dead branch would
*fail* the run rather than skip it.

::: danger Do not set `from` to the incoming sender
It is tempting: <code v-pre>{{ trigger.from }}</code> makes a reply look like it came from the
person who wrote in. Real providers reject it — Gmail and most others refuse to
send as an arbitrary sender, and anything that does get through fails SPF and
DMARC at the far end.

Leave `from` to the connection's own address and put the original sender in
`replyTo`.
:::

The single `INPUT` port carries **order, not data**: it says "send this once
that has happened". Several nodes can converge on it, and it is never required,
so a dead branch upstream leaves the mail unsent rather than the run failed.

