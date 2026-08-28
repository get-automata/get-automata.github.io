#!/usr/bin/env node
/**
 * Refreshes the reference snapshot from a running server.
 *
 *   pnpm sync                       # against localhost:1337
 *   AUTOMATA_API=http://… pnpm sync
 *
 * Every integration and node page on this site is
 * rendered from `docs/.vitepress/data/*.json` rather
 * than from prose that has to be kept in step by hand:
 * the server already knows its own node types, their
 * config schemas and their descriptions, so the only
 * honest way to document them is to ask it.
 *
 * The snapshot is committed. A docs build must not
 * need a server running — that would make the site
 * unbuildable from a clean checkout, and unbuildable
 * in CI, which is where it is actually built.
 *
 * Ports are the one thing the catalogue endpoint does
 * not answer: a node's ports depend on its config and
 * on what is wired into it, so they are resolved per
 * graph. What is captured here is each node **alone,
 * with empty config** — the shape it has the moment it
 * is dragged onto the canvas. Nodes whose ports grow
 * from config (`logic.switch`, `logic.merge`) say so
 * in their own prose; there is no config this could
 * pick that would be right for everyone.
 */

import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const api = (process.env.AUTOMATA_API ?? 'http://localhost:1337')
    .replace(/\/$/, '');

const out = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'docs/.vitepress/data',
);

async function get(path, init) {
    const response = await fetch(`${api}${path}`, init);

    if (!response.ok) {
        throw new Error(
            `${path} answered ${response.status} ${response.statusText}`,
        );
    }

    return response.json();
}

function save(name, value) {
    writeFileSync(
        join(out, name),
        `${JSON.stringify(value, null, 2)}\n`,
    );

    console.log(`  docs/.vitepress/data/${name}`);
}

try {
    const integrations = await get('/integrations');
    const nodes = await get('/integrations/nodes');

    const ports = await get('/integrations/nodes/ports', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
            nodes: nodes.map((node, index) => ({
                id: `n${index}`,
                type: node.type,
                config: {},
            })),
            edges: [],
        }),
    });

    console.log(
        `\n  ${integrations.length} integrations, ${nodes.length} node types, from ${api}\n`,
    );

    save('integrations.json', integrations);
    save('nodes.json', nodes);
    save('ports.json', ports);

    console.log('');
} catch (error) {
    console.error(`
  Could not read ${api}.

    ${error.message}

  Start the server first:

    cd automata-server && pnpm start:dev
`);
    process.exit(1);
}
