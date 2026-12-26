import type { Directive, DirectiveBinding, VNode } from 'vue';
import Tooltip from 'primevue/tooltip';
import type { TooltipOptions, TooltipValue } from './types';

const buildHtmlValue = (title: string, text?: string): string => {
  const textHtml = text ? `<span class="p-tooltip-content">${text}</span>` : '';
  return `<span class="p-tooltip-title">${title}</span>${textHtml}`;
};

const resolveBinding = (binding: DirectiveBinding<TooltipValue>): DirectiveBinding => {
  const base = { ...binding, dir: Tooltip };

  if (!binding.value || typeof binding.value === 'string') {
    return base;
  }

  const { title, text, ...rest } = binding.value as TooltipOptions;

  if (title) {
    return { ...base, value: { ...rest, value: buildHtmlValue(title, text), escape: false } };
  }

  return { ...base, value: { value: text, ...rest } };
};

const TooltipDirective: Directive<HTMLElement, TooltipValue> = {
  beforeMount(element: HTMLElement, binding: DirectiveBinding<TooltipValue>, vnode: VNode): void {
    Tooltip.beforeMount?.(element, resolveBinding(binding), vnode, null);
  },

  mounted(element: HTMLElement, binding: DirectiveBinding<TooltipValue>, vnode: VNode): void {
    Tooltip.mounted?.(element, resolveBinding(binding), vnode, null);
  },

  unmounted(element: HTMLElement, binding: DirectiveBinding<TooltipValue>, vnode: VNode): void {
    Tooltip.unmounted?.(element, resolveBinding(binding), vnode, null);
  },
};

export { TooltipDirective };
