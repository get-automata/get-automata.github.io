<script setup lang="ts">
import { computed } from 'vue';

import type { JsonSchema } from '../../data/reference.data.mjs';
import { fieldsOf, type Field } from '../schema';

const props = defineProps<{
    schema?: JsonSchema;
    empty?: string;
}>();

interface Row extends Field {
    path: string;
    depth: number;
}

/*
 * Nested objects are flattened into `parent.child`
 * rows rather than nested tables. The dotted name is
 * also the path an expression would take, so the table
 * doubles as the answer to "what do I write here".
 */
function flatten(fields: Field[], prefix = '', depth = 0): Row[] {
    return fields.flatMap(field => {
        const path = prefix ? `${prefix}.${field.name}` : field.name;

        return [
            { ...field, path, depth },
            ...flatten(field.children, path, depth + 1),
        ];
    });
}

const rows = computed(() => flatten(fieldsOf(props.schema)));

/*
 * Several connection schemas carry no `.describe()` at
 * all, and a column of empty cells reads as missing
 * information rather than as a column that does not
 * apply. Dropped when nothing would fill it.
 */
const hasNotes = computed(() =>
    rows.value.some(row => Boolean(row.description)),
);

/*
 * Bound rather than written inline: a literal `{{` in a
 * template is an interpolation, and this tooltip is
 * about the very syntax that collides with it.
 */
const fxTitle =
    'Accepts an expression as well as a literal: {{ … }} inside a string, or { "$expr": "…" } for the whole value';
</script>

<template>
    <table v-if="rows.length" class="schema-table">
        <thead>
            <tr>
                <th>Field</th>
                <th>Type</th>
                <th v-if="hasNotes">Notes</th>
            </tr>
        </thead>
        <tbody>
            <tr v-for="row in rows" :key="row.path">
                <td>
                    <code :style="{ marginLeft: `${row.depth * 0.9}rem` }">{{ row.path }}</code>
                    <sup v-if="row.required" class="schema-required" title="Required">*</sup>
                    <span v-if="row.expressible" class="schema-fx" :title="fxTitle">fx</span>
                </td>
                <td>
                    <span class="schema-type-cell">
                        <code class="schema-type">{{ row.type }}</code>
                        <span v-if="row.default !== undefined" class="schema-default">
                            = <code>{{ row.default }}</code>
                        </span>
                    </span>
                    <div v-if="row.constraint" class="schema-constraint">{{ row.constraint }}</div>
                </td>
                <td v-if="hasNotes">{{ row.description }}</td>
            </tr>
        </tbody>
    </table>

    <p v-else class="schema-empty">{{ empty ?? 'No configuration.' }}</p>
</template>
