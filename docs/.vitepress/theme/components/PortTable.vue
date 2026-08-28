<script setup lang="ts">
import { computed } from 'vue';

import type { Port } from '../../data/reference.data.mjs';
import { typeName } from '../schema';

const props = defineProps<{
    ports: Port[];
    kind: 'inputs' | 'outputs';
}>();

/* Same reason as SchemaTable's: no column beats an empty one. */
const hasNotes = computed(() =>
    props.ports.some(port => Boolean(port.schema?.description)),
);

/*
 * A port's *name* says nothing about what it means and
 * its schema says only the shape, so the description on
 * the schema is the row that earns its place — it is
 * where a node says what the port is for.
 */
</script>

<template>
    <table v-if="ports.length" class="port-table">
        <thead>
            <tr>
                <th>{{ kind === 'inputs' ? 'Input' : 'Output' }}</th>
                <th>Carries</th>
                <th v-if="hasNotes">Notes</th>
            </tr>
        </thead>
        <tbody>
            <tr v-for="port in ports" :key="port.id">
                <td>
                    <code>{{ port.id }}</code>
                    <sup v-if="port.required" class="schema-required" title="Must be connected">*</sup>
                    <span v-if="port.mode === 'COLLECTION'" class="port-mode" title="Several edges may converge here; the values accumulate into an array">many</span>
                </td>
                <td><code class="schema-type">{{ typeName(port.schema) }}</code></td>
                <td v-if="hasNotes">{{ port.schema?.description }}</td>
            </tr>
        </tbody>
    </table>

    <p v-else class="schema-empty">
        {{ kind === 'inputs'
            ? 'No inputs — this node starts a graph.'
            : 'No outputs — nothing runs after this node.' }}
    </p>
</template>
