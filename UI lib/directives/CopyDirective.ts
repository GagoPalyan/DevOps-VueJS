import { Icon } from '@/components';
import { type Directive, createVNode, render } from 'vue';
import { copyDirectiveToast } from './CopyDirective.service';
import type { HTMLElementExtended } from './types';

const addClasses = (element: HTMLElementExtended, isLink: boolean): void => {
  element.classList.add('v-copy');

  if (isLink) {
    element.classList.add('v-copy--link');
  }
};

const mountCopyIcon = (element: HTMLElementExtended): void => {
  if (element.copyIconContainer) {
    return;
  }

  element.copyIconContainer = document.createElement('span');
  element.copyIconVNode = createVNode(Icon, { icon: 'rectangle-on-rectangle' });
  render(element.copyIconVNode, element.copyIconContainer);
  element.appendChild(element.copyIconContainer);
};

const unmountCopyIcon = (element: HTMLElementExtended): void => {
  if (!element.copyIconContainer) {
    return;
  }

  render(null, element.copyIconContainer);
  element.copyIconContainer.remove();
  element.copyIconContainer = null;
  element.copyIconVNode = null;
};

const registerCopyHandler = (element: HTMLElementExtended): void => {
  if (element.copyClickHandler) {
    return;
  }

  element.copyClickHandler = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(element.originalText ?? '');
      copyDirectiveToast.positive('Copied to clipboard', 3000);
    } catch {
      copyDirectiveToast.negative('Failed to copy', 10000);
    }
  };

  element.addEventListener('click', element.copyClickHandler);
};

const unregisterCopyHandler = (element: HTMLElementExtended): void => {
  if (!element.copyClickHandler) {
    return;
  }

  element.removeEventListener('click', element.copyClickHandler);
  element.copyClickHandler = undefined;
};

const CopyDirective: Directive<HTMLElementExtended> = {
  mounted(element, binding): void {
    const isLink = Boolean(binding.modifiers?.link);
    element.originalText = element.textContent?.trim() ?? '';

    addClasses(element, isLink);
    mountCopyIcon(element);
    registerCopyHandler(element);
  },
  unmounted(element): void {
    unregisterCopyHandler(element);
    unmountCopyIcon(element);
    element.originalText = undefined;
  },
};

export { CopyDirective };
