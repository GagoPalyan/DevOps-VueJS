<template>
  <div class="p-virtual-scroller" @scroll="handleScroll">
    <div v-if="props.isLoading" class="p-virtual-scroller__loading">
      <slot name="loading">
        <Loader is-visible is-local />
      </slot>
    </div>

    <VirtualScroller
      v-if="props.items.length"
      :items="props.items"
      :item-size="actualItemSize"
      :num-tolerated-items="10"
      class="p-virtual-scroller__scroller"
      @scroll="handleScroll"
    >
      <template #item="slotProps: { item: T; options: VirtualScrollerItemOptions }">
        <div :ref="slotProps.options.index === 0 ? measureHeight : undefined">
          <slot name="item" :item="slotProps.item" :index="slotProps.options.index" />
        </div>
      </template>
    </VirtualScroller>

    <div v-if="!props.items.length && !props.isLoading" class="p-virtual-scroller__empty">
      <slot name="empty">
        <div>{{ props.emptyText }}</div>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T = unknown">
import { ref, onBeforeUnmount, ComponentPublicInstance } from 'vue';
import VirtualScroller, { VirtualScrollerItemOptions } from 'primevue/virtualscroller';
import Loader from '../Loader/Loader.vue';
import type { VirtualScrollerProps } from './types';

const props = withDefaults(defineProps<VirtualScrollerProps<T>>(), {
  items: () => [],
  isLoading: false,
  isLazyLoading: false,
  emptyText: 'No items',
});

const emit = defineEmits<{
  (event: 'lazy-load'): void;
}>();

const actualItemSize = ref<number>(1);
let resizeObserver: ResizeObserver | null = null;
let measuredElement: HTMLElement | null = null;

const updateHeight = (): void => {
  const height = measuredElement?.offsetHeight;

  if (height && actualItemSize.value !== height) {
    actualItemSize.value = height + 1;
  }
};

const measureHeight = (element: Element | ComponentPublicInstance | null): void => {
  const node = element as HTMLElement;
  if (measuredElement === node) {
    return;
  }

  resizeObserver?.disconnect();
  measuredElement = node;
  if (node) {
    resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(node);
  }
};

const handleScroll = (event: Event): void => {
  if (!props.isLazyLoading) {
    return;
  }

  const target = event.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;
  if (scrollTop + clientHeight >= scrollHeight - 10 && !props.isLoading) {
    emit('lazy-load');
  }
};

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  measuredElement = null;
});
</script>
