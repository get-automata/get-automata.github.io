# Running it

Two repositories, two terminals, [pnpm](https://pnpm.io) in both.

```bash
git clone https://github.com/get-automata/automata-server
git clone https://github.com/get-automata/automata-web
```

## The server

```bash
cd automata-server
pnpm install
pnpm start:dev          # http://localhost:1337
```

It boots with no configuration and nothing else running: SQLite in a file
(`automata.db`), the schema created from the entities, every environment
variable defaulted. CORS is open, so the editor can reach it.

::: tip There are no migrations
`DATABASE_SYNCHRONIZE` is on, so the schema follows the entities. That is the
right trade while the entities are still moving and the wrong one the moment
anybody else's data is in the file.
:::

[Every variable it reads →](/reference/configuration)

## The editor

```bash
cd automata-web
pnpm install
echo 'NEXT_PUBLIC_API_URL=http://localhost:1337' > .env
pnpm dev                # http://localhost:3000
```

The server has to be running — every hook talks to it directly, and there is no
mock mode.

::: warning `NEXT_PUBLIC_API_URL` is read at build time
`NEXT_PUBLIC_*` is inlined into the client bundle by `next build`, so a
production image is specific to the API it was built against. Pointing one
somewhere else means rebuilding, not restarting with a different variable.
:::

## In a container

The editor ships as an image to GHCR, built on Next's `standalone` output —
about 79 MB, running as a non-root user:

```bash
docker build -t automata-web \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example .

docker run -p 3000:3000 automata-web
```

Every build is tagged with its commit sha as well as `latest`. Deploy by sha:
`latest` cannot tell you what is running.

The server has no image yet.

## Checking it came up

```bash
curl localhost:1337/integrations           # what you can connect to
curl localhost:1337/integrations/nodes     # every node type
```

The second one is the same catalogue this site's
[integration pages](/integrations/) are generated from.
