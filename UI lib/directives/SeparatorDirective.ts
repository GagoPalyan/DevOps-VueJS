import type { Directive, DirectiveBinding } from 'vue';
import { SeparatorDirection } from './types';

const SEPARATOR_SIZE_PROPERTY = '--separator-size';

const applySize = (element: HTMLElement, value?: string): void => {
  if (value) {
    element.style.setProperty(SEPARATOR_SIZE_PROPERTY, value);
  } else {
    element.style.removeProperty(SEPARATOR_SIZE_PROPERTY);
  }
};

const SeparatorDirective: Directive<HTMLElement, string | undefined> = {
  mounted(element, binding: DirectiveBinding<string | undefined>): void {
    const isHorizontal = binding.arg === SeparatorDirection.Horizontal;
    element.classList.add('v-separator');
    element.classList.add(isHorizontal ? 'v-separator--horizontal' : 'v-separator--vertical');
    applySize(element, binding.value);
  },
  updated(element, binding: DirectiveBinding<string | undefined>): void {
    applySize(element, binding.value);
  },
  unmounted(element): void {
    element.classList.remove('v-separator', 'v-separator--horizontal', 'v-separator--vertical');
    element.style.removeProperty(SEPARATOR_SIZE_PROPERTY);
  },
};

export { SeparatorDirective };
