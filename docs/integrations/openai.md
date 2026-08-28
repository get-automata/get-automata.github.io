# OpenAI

Chat models, on OpenAI or anything speaking its API — `baseUrl` points the
same node at a compatible endpoint.

## Connection

<ConnectionFields integration="openai" />

## Nodes

### LLM Call {#openai-llm}

<NodeDetail type="openai.llm" />

**The prompt is config, not a port.** It used to be a port, and a second one
carried the system message; both are gone. A prompt is something the node
*knows*, and expressing it as config means one edge instead of three and a
prompt that can weave values in:

```
Summarise this email in two sentences.

From: {{ trigger.from.address }}
Subject: {{ trigger.subject }}

{{ trigger.text }}
```

The old `SYSTEM` port is the cautionary tale behind
[ports or config](/guide/ports-or-config): it was required, so putting the
system message behind a `logic.if` and taking the other branch did not skip
the model call — it *failed* it.

`schema` asks for structured output. With one set, `RESPONSE` carries the
parsed value beside the text.

::: warning It costs money
Every run, every retry, every press of **Test node**. There is no dry mode.
:::

