<script setup lang="ts">
import { computed } from 'vue';

import { data } from '../../data/reference.data.mjs';
import SchemaTable from './SchemaTable.vue';
import PortTable from './PortTable.vue';

const props = defineProps<{ type: string }>();

const node = computed(() =>
    data.nodes.find(one => one.type === props.type),
);
</script>

<template>
    <div v-if="node" class="node-detail">
        <p class="node-badges">
            <code class="node-type">{{ node.type }}</code>
            <span v-if="node.trigger" class="badge badge-trigger">trigger</span>
            <span v-if="node.requiresConnection" class="badge badge-connection">needs a connection</span>
        </p>

        <p v-if="node.description" class="node-description">{{ node.description }}</p>

        <h4>Config</h4>
        <SchemaTable :schema="node.config" empty="Nothing to configure." />

        <h4>Ports</h4>
        <PortTable :ports="node.inputs" kind="inputs" />
        <PortTable :ports="node.outputs" kind="outputs" />
    </div>

    <p v-else class="node-missing">
        No node type <code>{{ type }}</code> in the reference snapshot.
        Run <code>pnpm sync</code> against a server that registers it.
    </p>
</template>
