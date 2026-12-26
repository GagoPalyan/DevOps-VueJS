<template>
  <div class="p-autocomplete-container" :style="containerStyles">
    <label v-if="props.label" :for="props.autocompleteId" :class="labelClasses">{{ props.label }}</label>
    <div :class="autocompleteWrapperClasses">
      <Icon v-if="props.icon" :icon="props.icon" class="p-autocomplete-icon" />
      <AutoComplete
        ref="inputRef"
        :model-value="localModelValue"
        :suggestions="props.options"
        :placeholder="props.placeholder"
        :disabled="props.disabled"
        :invalid="props.invalid"
        :input-id="props.autocompleteId"
        :append-to="props.appendTo"
        :loading="props.loading"
        :min-length="props.minLength"
        :delay="props.delay"
        :complete-on-focus="props.completeOnFocus"
        :option-label="props.optionLabel"
        :virtual-scroller-options="virtualScrollerOptions"
        :scroll-height="calculatedScrollHeight"
        @complete="handleComplete"
        @clear="handleClear"
        @item-select="handleSelect"
        @update:model-value="updateModelValue"
      >
        <template #option="{ option }">
          <slot name="option">
            <MenuItem
              :left-icon="option?.icon"
              :label="option?.label"
              :size="props.size"
              :is-tooltip="props.isTooltip"
              style="width: 100%"
            />
          </slot>
        </template>
      </AutoComplete>
      <Button
        v-if="isClearButtonShown"
        icon-left="xmark-circle"
        class="p-autocomplete-clear-button"
        @click="clearModelValue"
      />
    </div>
    <ErrorMessage v-if="props.invalid && props.errorMessage" :text="props.errorMessage" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { SizesEnum } from '@/enums/common';
import AutoComplete, { AutoCompleteCompleteEvent, AutoCompleteItemSelectEvent } from 'primevue/autocomplete';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Icon } from '@/components/Icon';
import { MenuItem } from '@/components/MenuItem';
import { AutocompleteOption, AutocompleteProps } from './types';

const props = withDefaults(defineProps<AutocompleteProps>(), {
  invalid: false,
  errorMessage: '',
  label: '',
  size: SizesEnum.MEDIUM,
  autocompleteId: '',
  disabled: false,
  width: '100%',
  type: 'default',
  isClearable: false,
  placeholder: '',
  appendTo: 'self',
  loading: false,
  minLength: 1,
  delay: 300,
  completeOnFocus: true,
  optionLabel: 'label',
  isVirtualized: false,
  isTooltip: true,
  scrollHeight: 200,
});

const emit = defineEmits<{
  (event: 'update:modelValue', payload: AutocompleteOption | null): void;
  (event: 'complete', payload: { query: string }): void;
  (event: 'clear'): void;
  (event: 'item-select', payload: AutocompleteOption): void;
}>();

enum OptionHeightEnum {
  sm = 32,
  md = 40,
  lg = 48,
}

const localModelValue = ref<AutocompleteOption | null>(props.modelValue);
const inputRef = ref<AutoComplete | null>(null);

const autocompleteWrapperClasses = computed<(string | false)[]>(() => [
  'w-full',
  'p-autocomplete-wrapper',
  `p-autocomplete-wrapper-${props.size}`,
  props.type === 'emphasis' && 'p-autocomplete-wrapper-emphasis',
  props.disabled && 'p-disabled',
  props.invalid && 'p-invalid',
]);

const labelClasses = computed<(string | Record<string, boolean | undefined>)[]>(() => [
  'block',
  'mb-2',
  { 'p-label-12': props.size === SizesEnum.SMALL },
  { 'p-label-14': props.size === SizesEnum.MEDIUM },
  { 'p-label-16': props.size === SizesEnum.LARGE },
]);

const containerStyles = computed<Record<string, string>[]>(() => [
  {
    width: props.width,
  },
]);

const isClearButtonShown = computed<boolean | null>(() => props.isClearable && localModelValue.value && !props.loading);
const virtualScrollHeight = computed<string>(() => {
  const calculatedHeight = props.options.length * OptionHeightEnum[props.size];
  if (calculatedHeight > props.scrollHeight) {
    return `${props.scrollHeight}px`;
  }
  if (props.options.length) {
    return `${calculatedHeight + 10}px`;
  }
  return `${OptionHeightEnum[props.size] + 8}px`;
});

const virtualScrollerOptions = computed<Record<string, boolean | OptionHeightEnum> | undefined>(() =>
  props.isVirtualized
    ? {
        itemSize: OptionHeightEnum[props.size],
        autoSize: true,
        showLoader: true,
      }
    : undefined
);

const calculatedScrollHeight = computed<string>(() =>
  props.isVirtualized ? virtualScrollHeight.value : `${props.scrollHeight}px`
);

const handleComplete = (event: { query: string }): void => {
  emit('complete', event as AutoCompleteCompleteEvent);
};

const handleClear = (): void => {
  emit('clear');
};

const handleSelect = (event: AutoCompleteItemSelectEvent): void => {
  const selectedOption: AutocompleteOption = event.value;
  emit('item-select', selectedOption);
};

const clearModelValue = (): void => {
  localModelValue.value = null;
  emit('update:modelValue', null);
  const inputElement = (inputRef.value as null | { $el?: HTMLInputElement })?.$el?.querySelector('input');
  if (inputElement) {
    inputElement.value = '';
    inputElement.focus();
    const event = new Event('input', { bubbles: true });
    inputElement.dispatchEvent(event);
  }
};

watch(
  () => props.modelValue,
  (newValue: AutocompleteProps['modelValue']) => {
    localModelValue.value = newValue;
  }
);

const updateModelValue = (value: AutocompleteOption): void => {
  localModelValue.value = value;
  emit('update:modelValue', value);
};
</script>
