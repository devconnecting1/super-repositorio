<template>
	<div class="flex items-center gap-1.5 text-sm text-ink-gray-5">
		<span class="truncate">{{ time }}</span>
	</div>
</template>
<script setup lang="ts">
defineProps<{ time: string }>();
</script>
