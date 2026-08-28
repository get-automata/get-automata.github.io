# Connections

Credentials for one integration, stored once and pointed at by name.

A node type that declares `requiresConnection` cannot be published without
one — the validator rejects it with `CONNECTION_REQUIRED` — and during
execution `context.connection` is guaranteed to be set.

```bash
POST /connections
{
  "integrationType": "smtp",
  "name": "work mail",
  "config": { "host": "smtp.example.com", "port": 587, … }
}
```

## Config is write-only

It goes in and never comes back. The public shape omits it entirely and reports
`configuredFields` — the key **names** — instead, so the UI can show *that* a
field is set but never its value.

```json
{
  "id": "…",
  "integrationType": "smtp",
  "name": "work mail",
  "configuredFields": ["host", "port", "user", "password"]
}
```

Editing works around that rather than weakening it. The edit form cannot
prefill anything, so its fields start blank and **blank means "keep"**: nothing
is required, a cleared field sends `undefined` rather than `""`, and the server
merges what it was sent into what it holds. Sending `""` would store an empty
string, which is why the filter is on value and not just presence.

The integration itself is fixed — config is shaped by it — so changing that
means delete and recreate.

::: danger Stored in plain text
`config` is written to the database unencrypted, and there is no
authentication in front of any endpoint. Write-only over the API keeps
credentials off the screen; it does not keep them off the disk. Treat the
database file as the secret.
:::

## Only integrations with something to configure

`logic`, `time` and `debug` declare an empty config schema, so a connection to
them would be a name and nothing else — and since none of their nodes sets
`requiresConnection`, it could never be selected anywhere. The editor does not
offer to create one.

The rest declare real fields:

<IntegrationIndex />

Each integration page lists exactly what its connection needs.

## Clients

An integration may define `createClient(config)`. When it does, whatever it
returns is handed to every node using that connection as
`context.connection.client`.

It is built **once per connection per execution** and shared, which is why a
trigger is deliberately *not* given one: the pooled client is shared with every
node using the same connection, so a subscription built on it could not be torn
down on `deactivate()` without breaking them. A trigger that needs a live
connection opens its own from `config`, and its lifetime is the activation's.

## Masking is cosmetic

Fields whose name looks like a credential are masked in the editor's form. That
keeps them off the screen over someone's shoulder. It is not storage security —
see the warning above.

## The API

```bash
GET    /connections?integrationType=smtp
POST   /connections           { integrationType, name, config }
GET    /connections/:id
PUT    /connections/:id       { name?, config? }   — config is merged
DELETE /connections/:id
```

[Writing an integration that needs one →](/extend/connections)
