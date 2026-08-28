<script setup lang="ts">
import { data } from '../../data/reference.data.mjs';
</script>

<template>
    <p class="site-stats">
        <strong>{{ data.counts.integrations }}</strong> integrations ·
        <strong>{{ data.counts.nodes }}</strong> node types ·
        <strong>{{ data.counts.triggers }}</strong> of them triggers
    </p>
</template>
