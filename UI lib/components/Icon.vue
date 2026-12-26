<template>
  <span :class="wrapperClasses" v-bind="$attrs">
    <component :is="iconComponent" :color="resolvedProps.color" />
  </span>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { SizesEnum } from '@/enums/common';
import { ExtendedSizeVariants, IconOptions, IconProps } from './types';
import { DEFAULT_BACKGROUND_MAP, ORDER_SIZES } from './constants';

const props = defineProps<IconProps>();

defineOptions({
  inheritAttrs: false,
});

const resolvedProps = computed((): IconOptions => {
  if (typeof props.icon === 'string') {
    return { name: props.icon, size: SizesEnum.MEDIUM, color: 'currentColor' };
  }

  return {
    ...props.icon,
    size: props.icon.size || SizesEnum.MEDIUM,
    color: props.icon.color || 'currentColor',
  };
});

const computedBackgroundSize = computed<ExtendedSizeVariants | undefined>(() => {
  if (resolvedProps.value.backgroundSize || resolvedProps.value.backgroundShape) {
    return resolvedProps.value.backgroundSize || DEFAULT_BACKGROUND_MAP[resolvedProps.value.size || 'md'];
  }
  return undefined;
});

const computedIconSize = computed<ExtendedSizeVariants | undefined>(() => {
  if (resolvedProps.value.backgroundSize || resolvedProps.value.backgroundShape) {
    const iconIndex = ORDER_SIZES.indexOf(resolvedProps.value.size || 'md');
    const bgIndex = ORDER_SIZES.indexOf(computedBackgroundSize.value || 'md');

    if (iconIndex > bgIndex) {
      return ORDER_SIZES[bgIndex];
    }
  }
  return resolvedProps.value.size;
});

const wrapperClasses = computed<string[]>(() => {
  const hasBackground = Boolean(
    resolvedProps.value.backgroundSize || resolvedProps.value.backgroundShape || resolvedProps.value.backgroundRadius
  );
  return [
    'p-icon-wrapper',
    `p-icon-${computedIconSize.value}`,
    resolvedProps.value.variant && `p-icon-${resolvedProps.value.variant}`,
    hasBackground && 'p-icon--with-bg',
    resolvedProps.value.backgroundColor && 'p-icon--custom-color',
    resolvedProps.value.backgroundRadius && 'p-icon--custom-radius',
    resolvedProps.value.backgroundShape && `p-icon-bg--${resolvedProps.value.backgroundShape}`,
    hasBackground && computedBackgroundSize.value && `p-icon--with-bg-${computedBackgroundSize.value}`,
  ].filter(Boolean) as string[];
});

const clearAndUpper = (text: string): string => text.replace(/-/, '').toUpperCase();
const convertToPascalCase = (text: string): string => text.replace(/(^\w|-\w)/g, clearAndUpper);

const iconComponent = computed(() => {
  const { name } = resolvedProps.value;

  return defineAsyncComponent(() => import(`@/icons/Icon${convertToPascalCase(name)}.vue`));
});
</script>

<style scoped lang="scss" v-bind="resolvedProps">
.p-icon-wrapper {
  &.p-icon--custom-color {
    background-color: v-bind('resolvedProps.backgroundColor');
  }
  &.p-icon--custom-radius {
    border-radius: v-bind('resolvedProps.backgroundRadius');
  }
}
</style>
