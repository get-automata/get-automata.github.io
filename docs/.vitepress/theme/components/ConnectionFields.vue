<script setup lang="ts">
import { computed } from 'vue';

import { data } from '../../data/reference.data.mjs';
import SchemaTable from './SchemaTable.vue';

const props = defineProps<{ integration: string }>();

const integration = computed(() =>
    data.integrations.find(one => one.type === props.integration),
);
</script>

<template>
    <SchemaTable
        v-if="integration"
        :schema="integration.config"
        empty="This integration declares no connection fields, so a connection to it would be a name and nothing else — which is why the editor does not offer to create one."
    />
</template>
