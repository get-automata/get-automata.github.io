<script setup lang="ts">
import { data } from '../../data/reference.data.mjs';
</script>

<template>
    <table class="integration-index">
        <thead>
            <tr>
                <th>Integration</th>
                <th>Nodes</th>
                <th>Connection</th>
            </tr>
        </thead>
        <tbody>
            <tr v-for="integration in data.integrations" :key="integration.type">
                <td>
                    <a :href="`/integrations/${integration.type}`">{{ integration.name }}</a>
                    <div class="integration-blurb">{{ integration.description }}</div>
                </td>
                <td>
                    <code v-for="node in integration.nodes" :key="node.type" class="node-chip">
                        {{ node.type.split('.')[1] }}
                    </code>
                </td>
                <td>
                    <span v-if="integration.configurable">required</span>
                    <span v-else class="schema-empty">none</span>
                </td>
            </tr>
        </tbody>
    </table>
</template>
