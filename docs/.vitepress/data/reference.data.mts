import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { defineLoader } from 'vitepress';

/**
 * The node and integration reference, read from the
 * snapshot in this directory.
 *
 * Every table on an integration page comes from here
 * rather than from prose someone has to remember to
 * update: the server already knows its node types,
 * their config schemas and the description on every
 * field, and asking it is the only way the two stay
 * in step. `pnpm sync` refreshes the snapshot.
 *
 * The snapshot is committed on purpose — a docs build
 * that needed a running API could not be built from a
 * clean checkout, which is exactly what CI does.
 */

const here = dirname(fileURLToPath(import.meta.url));

const files = [
    join(here, 'integrations.json'),
    join(here, 'nodes.json'),
    join(here, 'ports.json'),
];

export interface JsonSchema {
    type?: string | string[];
    description?: string;
    default?: unknown;
    properties?: Record<string, JsonSchema>;
    required?: string[];
    items?: JsonSchema;
    anyOf?: JsonSchema[];
    oneOf?: JsonSchema[];
    enum?: unknown[];
    const?: unknown;
    additionalProperties?: boolean | JsonSchema;
    propertyNames?: JsonSchema;
    format?: string;
    minLength?: number;
    minimum?: number;
    maximum?: number;
    exclusiveMinimum?: number;
    [key: string]: unknown;
}

export interface Port {
    id: string;
    name: string;
    schema: JsonSchema;
    required?: boolean;
    mode?: 'VALUE' | 'COLLECTION';
}

export interface NodeReference {
    type: string;
    name: string;
    description?: string;
    integrationType: string;
    requiresConnection: boolean;
    trigger: boolean;
    config: JsonSchema;
    inputs: Port[];
    outputs: Port[];

    /** `smtp.sendMail` → `smtp-sendmail`, for anchors. */
    slug: string;
}

export interface IntegrationReference {
    type: string;
    name: string;
    description?: string;
    config: JsonSchema;
    nodes: NodeReference[];

    /** Whether a connection to it carries any fields at all. */
    configurable: boolean;
}

export interface Reference {
    integrations: IntegrationReference[];
    nodes: NodeReference[];
    counts: {
        integrations: number;
        nodes: number;
        triggers: number;
    };
}

declare const data: Reference;
export { data };

export default defineLoader({
    watch: files,

    load(): Reference {
        const [integrations, nodes, ports] = files.map(
            file => JSON.parse(readFileSync(file, 'utf8')),
        );

        const portsByType = new Map<string, { inputs: Port[]; outputs: Port[] }>(
            ports.map((entry: { type: string; inputs: Port[]; outputs: Port[] }) => [
                entry.type,
                { inputs: entry.inputs, outputs: entry.outputs },
            ]),
        );

        const resolved: NodeReference[] = nodes.map(
            (node: Omit<NodeReference, 'inputs' | 'outputs' | 'slug'>) => ({
                ...node,
                slug: node.type.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                inputs: portsByType.get(node.type)?.inputs ?? [],
                outputs: portsByType.get(node.type)?.outputs ?? [],
            }),
        );

        return {
            nodes: resolved,

            integrations: integrations.map(
                (integration: Omit<IntegrationReference, 'nodes' | 'configurable'>) => ({
                    ...integration,
                    configurable:
                        Object.keys(integration.config?.properties ?? {}).length > 0,
                    nodes: resolved.filter(
                        node => node.integrationType === integration.type,
                    ),
                }),
            ),

            counts: {
                integrations: integrations.length,
                nodes: resolved.length,
                triggers: resolved.filter(node => node.trigger).length,
            },
        };
    },
});
