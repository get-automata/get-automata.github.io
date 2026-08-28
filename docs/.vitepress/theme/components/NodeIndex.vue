<script setup lang="ts">
import { computed } from 'vue';

import { data } from '../../data/reference.data.mjs';

const props = defineProps<{
    /** Restrict to one integration; omitted lists every node. */
    integration?: string;
}>();

const nodes = computed(() =>
    props.integration
        ? data.nodes.filter(node => node.integrationType === props.integration)
        : data.nodes,
);

const pageOf = (integrationType: string) =>
    `/integrations/${integrationType}`;
</script>

<template>
    <table class="node-index">
        <thead>
            <tr>
                <th>Node</th>
                <th v-if="!integration">Integration</th>
                <th>What it does</th>
            </tr>
        </thead>
        <tbody>
            <tr v-for="node in nodes" :key="node.type">
                <td>
                    <a :href="`${pageOf(node.integrationType)}#${node.slug}`">
                        <code>{{ node.type }}</code>
                    </a>
                    <span v-if="node.trigger" class="badge badge-trigger">trigger</span>
                </td>
                <td v-if="!integration">
                    <a :href="pageOf(node.integrationType)">{{ node.integrationType }}</a>
                </td>
                <td>{{ node.description ?? node.name }}</td>
            </tr>
        </tbody>
    </table>
</template>
