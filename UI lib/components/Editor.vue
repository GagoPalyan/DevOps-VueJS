<template>
  <div class="editor">
    <div ref="wrapperRef" class="editor__container p-editor-container" :class="classes">
      <Editor
        ref="editorRef"
        v-bind="$attrs"
        :model-value="props.modelValue"
        :placeholder="props.placeholder"
        :readonly="props.isReadonly"
        @load="onEditorLoad"
        @update:model-value="emit('update:modelValue', $event)"
      >
        <template #toolbar>
          <div>
            <div class="ql-formats editor__toolbar">
              <select class="ql-header">
                <option selected></option>
                <option value="1"></option>
                <option value="2"></option>
              </select>
              <div class="editor__toolbar--divider" />
              <div class="editor__toolbar--group">
                <button class="ql-bold" />
                <button class="ql-italic" />
                <button class="ql-underline" />
              </div>
              <div class="editor__toolbar--divider" />
              <div class="editor__toolbar--group">
                <button class="ql-list" value="bullet" />
                <button class="ql-list" value="ordered" />
                <select class="ql-align">
                  <option selected></option>
                  <option value="center"></option>
                  <option value="right"></option>
                  <option value="justify"></option>
                </select>
              </div>
              <div class="editor__toolbar--divider" />
              <div class="editor__toolbar--group">
                <button class="ql-code" />
                <button class="ql-link" />
              </div>
            </div>
          </div>
        </template>
      </Editor>
    </div>
    <ErrorMessage v-if="props.isInvalid && props.errorMessage" :text="props.errorMessage" />
  </div>
</template>

<script setup lang="ts">
import Editor from 'primevue/editor';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type QuillType from 'quill';
import { SurfaceVariantsEnum } from '@/enums';
import type { EditorProps, EditorEmits } from './types';
import ErrorMessage from '../ErrorMessage/ErrorMessage.vue';

const props = withDefaults(defineProps<EditorProps>(), {
  modelValue: '',
  placeholder: 'Add description…',
  isReadonly: false,
  isInvalid: false,
  errorMessage: '',
  variant: SurfaceVariantsEnum.DEFAULT,
});

const emit = defineEmits<EditorEmits>();

const wrapperRef = ref<HTMLElement | null>(null);
const editorRef = ref<(InstanceType<typeof Editor> & { quill?: QuillType }) | null>(null);

const configureQuillTooltip = (quill: QuillType): void => {
  const { container } = quill;
  const tooltip = (quill.theme as { tooltip?: { boundsContainer: HTMLElement } } | undefined)?.tooltip;

  quill.options.bounds = container;

  if (tooltip) {
    tooltip.boundsContainer = container;
  }
};

const onEditorLoad = ({ instance }: { instance: QuillType }): void => {
  configureQuillTooltip(instance);
  instance.clipboard.dangerouslyPasteHTML(props.modelValue);
  instance.blur();
};

const classes = computed<(string | false)[]>(() => [
  props.isInvalid && 'editor__container--invalid',
  props.isReadonly && 'editor__container--readonly',
  `editor__container--${props.variant}`,
]);

const handleWrapperClick = (): void => {
  const root = wrapperRef.value;
  if (!root) {
    return;
  }

  const input = root.querySelector('.ql-tooltip input[data-link]') as HTMLInputElement | null;

  if (input) {
    input.placeholder = 'Enter link...';
  }
};

onMounted((): void => {
  wrapperRef.value?.addEventListener('click', handleWrapperClick);
});

onBeforeUnmount((): void => {
  wrapperRef.value?.removeEventListener('click', handleWrapperClick);
});
</script>
