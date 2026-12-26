import { nextTick, type Directive, type DirectiveBinding, type VNode } from 'vue';
import Tooltip from 'primevue/tooltip';
import { HTMLElementExtended } from './types';

const getTooltipBinding = (bindings: DirectiveBinding): DirectiveBinding => {
  const { tooltip, ...positionModifiers } = bindings.modifiers;

  return {
    instance: bindings.instance,
    dir: Tooltip,
    value: bindings.value,
    oldValue: undefined,
    arg: bindings.arg,
    modifiers: Object.keys(positionModifiers).length ? positionModifiers : { top: true, tooltip },
  };
};

const applyTooltip = async (element: HTMLElementExtended, bindings: DirectiveBinding, vnode: VNode): Promise<void> => {
  const tooltipBinding = getTooltipBinding(bindings);
  await nextTick();

  if (element.scrollWidth > element.offsetWidth) {
    element.truncatedTooltipActive = true;
    Tooltip.beforeMount?.(element, tooltipBinding, vnode, null);
    Tooltip.mounted?.(element, tooltipBinding, vnode, null);
  }
};

const destroyTooltip = (element: HTMLElementExtended, bindings: DirectiveBinding, vnode: VNode): void => {
  if (element.truncatedTooltipActive) {
    element.truncatedTooltipActive = false;
    Tooltip.beforeUnmount?.(element, bindings, vnode, null);
    Tooltip.unmounted?.(element, bindings, vnode, null);
  }
};

const updateTooltip = (
  element: HTMLElementExtended,
  bindings: DirectiveBinding,
  vnode: VNode,
  prevVNode: VNode
): void => {
  const tooltipBinding = getTooltipBinding(bindings);

  if (element.scrollWidth > element.offsetWidth) {
    if (element.truncatedTooltipActive) {
      Tooltip.beforeUpdate?.(element, tooltipBinding, vnode, prevVNode);
      Tooltip.updated?.(element, tooltipBinding, vnode, prevVNode);
    } else {
      applyTooltip(element, bindings, vnode);
    }
  } else {
    destroyTooltip(element, bindings, vnode);
  }
};

const TruncatedDirective: Directive<HTMLElementExtended, string> = {
  mounted(element: HTMLElementExtended, bindings: DirectiveBinding<string>, vnode: VNode): void {
    element.classList.add('v-truncated');
    if (!bindings.value || !bindings.modifiers.tooltip) {
      return;
    }

    applyTooltip(element, bindings, vnode);
  },

  updated(element: HTMLElementExtended, bindings: DirectiveBinding<string>, vnode: VNode, prevVNode: VNode): void {
    if (!element.classList.contains('v-truncated')) {
      element.classList.add('v-truncated');
    }

    if (!bindings.value || !bindings.modifiers.tooltip || bindings.oldValue === bindings.value) {
      return;
    }

    updateTooltip(element, bindings, vnode, prevVNode);
  },

  unmounted(element: HTMLElementExtended, bindings: DirectiveBinding<string>, vnode: VNode): void {
    destroyTooltip(element, bindings, vnode);
  },
};

export { TruncatedDirective };
