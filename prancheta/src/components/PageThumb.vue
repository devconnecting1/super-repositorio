<template>
	<div ref="box" class="relative w-full overflow-hidden bg-white" :class="fill ? 'h-full' : 'aspect-video'">
		<!-- sem scripts: a miniatura só desenha a página -->
		<iframe
			v-if="html"
			:srcdoc="html"
			sandbox=""
			scrolling="no"
			loading="lazy"
			tabindex="-1"
			aria-hidden="true"
			class="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
			:style="{ width: `${baseWidth}px`, height: `${frameHeight}px`, transform: `scale(${scale})` }" />
	</div>
</template>
<script setup lang="ts">
import { useElementSize } from "@vueuse/core";
import { computed, ref } from "vue";

const props = withDefaults(defineProps<{ html: string; baseWidth?: number; fill?: boolean }>(), {
	baseWidth: 1280,
	fill: false,
});

const box = ref<HTMLElement | null>(null);
const { width, height } = useElementSize(box);
const scale = computed(() => (width.value || 250) / props.baseWidth);
const frameHeight = computed(() => (height.value ? height.value / scale.value : (props.baseWidth * 9) / 16));
</script>
