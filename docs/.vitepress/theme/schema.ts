import type { JsonSchema } from '../data/reference.data.mjs';

/**
 * Turning a node's JSON Schema into something readable.
 *
 * The schemas come from zod's `toJSONSchema()`, so they
 * use a handful of encodings that are exactly wrong to
 * show verbatim:
 *
 * - an optional field is `anyOf: [T, { type: 'null' }]`,
 *   which reads as a union but means "may be absent";
 * - an **expressible** field is `anyOf: [T, { $expr }]`,
 *   which is not a union the author picks between but a
 *   second way of writing the same field;
 * - a field with a `.default()` is listed in `required`,
 *   because JSON Schema has no way to say "always present
 *   once parsed, but you need not supply it".
 *
 * All three are unwrapped here rather than in the
 * components, so every table on the site agrees about
 * what a field is.
 */

export interface Field {
    name: string;
    type: string;
    constraint?: string;
    required: boolean;
    default?: unknown;
    description?: string;

    /** Accepts `{{ … }}` or `{ "$expr": … }` as well as a literal. */
    expressible: boolean;

    /** One level down, for a field that is itself an object. */
    children: Field[];
}

function isExpressionBranch(schema: JsonSchema): boolean {
    return (
        Array.isArray(schema?.required) &&
        schema.required.length === 1 &&
        schema.required[0] === '$expr'
    );
}

export function isExpressible(schema: JsonSchema | undefined): boolean {
    return Boolean(
        schema?.anyOf?.some(isExpressionBranch),
    );
}

/**
 * The schema with zod's wrappers taken off: the
 * expression branch dropped, `null` dropped, and the
 * union's own `default` and `description` carried down
 * onto what is left.
 *
 * The carry-down matters. Zod puts both on the union
 * rather than on the branch, so a reader that recursed
 * straight into `anyOf[0]` would lose every default and
 * every `.describe()` on an optional field — which is
 * most of them.
 */
export function unwrap(schema: JsonSchema | undefined): JsonSchema {
    if (!schema) {
        return {};
    }

    const branches = schema.anyOf ?? schema.oneOf;

    if (!branches) {
        return schema;
    }

    const kept = branches.filter(
        branch =>
            !isExpressionBranch(branch) &&
            branch.type !== 'null',
    );

    if (kept.length !== 1) {
        return schema;
    }

    return {
        ...unwrap(kept[0]),
        default: kept[0].default ?? schema.default,
        description: kept[0].description ?? schema.description,
    };
}

function literal(value: unknown): string {
    return typeof value === 'string'
        ? `"${value}"`
        : JSON.stringify(value);
}

/** `{ text, model, … }` rather than `object`. */
export function typeName(input: JsonSchema | undefined): string {
    const schema = unwrap(input);

    if (schema.enum) {
        return schema.enum.map(literal).join(' | ');
    }

    if (schema.const !== undefined) {
        return literal(schema.const);
    }

    if (schema.anyOf || schema.oneOf) {
        return (schema.anyOf ?? schema.oneOf ?? [])
            .map(typeName)
            .join(' | ');
    }

    if (schema.type === 'array' || schema.items) {
        const item = typeName(schema.items);

        return item === 'any' ? 'any[]' : `${item}[]`;
    }

    if (schema.properties) {
        const keys = Object.keys(schema.properties);

        return keys.length > 4
            ? `{ ${keys.slice(0, 4).join(', ')}, … }`
            : `{ ${keys.join(', ')} }`;
    }

    if (schema.type === 'object') {
        const values = typeof schema.additionalProperties === 'object'
            ? typeName(schema.additionalProperties)
            : 'any';

        return `Record<string, ${values}>`;
    }

    if (Array.isArray(schema.type)) {
        return schema.type.join(' | ');
    }

    /*
     * No `type` at all is zod's `z.unknown()`, which is
     * most input ports: they accept anything, and saying
     * so is the honest answer rather than a guess.
     */
    return (schema.type as string) ?? 'any';
}

/** The bits of a schema a type name cannot carry. */
export function constraintOf(input: JsonSchema | undefined): string | undefined {
    const schema = unwrap(input);
    const notes: string[] = [];

    if (schema.minLength === 1) {
        notes.push('non-empty');
    } else if (typeof schema.minLength === 'number') {
        notes.push(`≥ ${schema.minLength} characters`);
    }

    if (schema.format) {
        notes.push(schema.format);
    }

    if (schema.type === 'integer') {
        notes.push('integer');
    }

    if (typeof schema.exclusiveMinimum === 'number') {
        notes.push(`> ${schema.exclusiveMinimum}`);
    } else if (typeof schema.minimum === 'number') {
        notes.push(`≥ ${schema.minimum}`);
    }

    if (typeof schema.maximum === 'number') {
        notes.push(`≤ ${schema.maximum}`);
    }

    return notes.length > 0 ? notes.join(', ') : undefined;
}

export function defaultOf(input: JsonSchema | undefined): string | undefined {
    const value = unwrap(input).default;

    if (value === undefined) {
        return undefined;
    }

    const shown = JSON.stringify(value);

    return shown.length > 40 ? `${shown.slice(0, 39)}…` : shown;
}

/**
 * A schema's own fields, one row each.
 *
 * `depth` stops at two levels. Deeper than that the
 * table stops being easier to read than the schema it
 * describes, and nothing registered goes deeper.
 */
export function fieldsOf(
    input: JsonSchema | undefined,
    depth = 0,
): Field[] {
    const schema = unwrap(input);
    const properties = schema.properties ?? {};
    const required = new Set(schema.required ?? []);

    return Object.entries(properties).map(([name, raw]) => {
        const value = unwrap(raw);
        const hasDefault = value.default !== undefined;

        return {
            name,
            type: typeName(raw),
            constraint: constraintOf(raw),

            /*
             * A field with a default is listed in
             * `required` by zod — it is always present
             * *after* parsing — but the author does not
             * have to supply it, and that is the question
             * this column answers.
             */
            required: required.has(name) && !hasDefault,

            default: hasDefault ? defaultOf(raw) : undefined,
            description: value.description ?? raw.description,
            expressible: isExpressible(raw),

            children:
                depth < 2 && value.properties
                    ? fieldsOf(value, depth + 1)
                    : [],
        };
    });
}

/** Whether a schema says anything at all about its shape. */
export function isKnown(input: JsonSchema | undefined): boolean {
    const schema = unwrap(input);

    return Boolean(
        schema.type ||
        schema.properties ||
        schema.items ||
        schema.enum ||
        schema.anyOf ||
        schema.oneOf,
    );
}
