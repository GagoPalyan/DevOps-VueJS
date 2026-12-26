import { createApp, type Directive, type DirectiveBinding } from 'vue';
import { Loader } from '@/components/Loader';
import { HTMLElementExtended, LoaderOptions } from './types';

const unmountLoader = (element: HTMLElementExtended): void => {
  if (element.appLoaderInstance) {
    element.appLoaderInstance.unmount();
    element.appLoaderInstance = null;
  }

  if (element.loaderContainer) {
    element.loaderContainer.remove();
    element.loaderContainer = null;
  }

  element.style.position = element.loaderOriginalPosition ?? '';
  element.loaderOriginalPosition = null;
};

const mountLoader = (element: HTMLElementExtended, bindings: DirectiveBinding<LoaderOptions>): void => {
  if (!element.loaderContainer) {
    element.loaderContainer = document.createElement('div');
    element.loaderContainer.style.cssText = 'position: absolute; inset: 0; z-index: 10; transform: translateZ(0);';
  }

  if (!element.appLoaderInstance) {
    element.appLoaderInstance = createApp(Loader, {
      variant: bindings.value.variant ?? 'default',
      text: bindings.value.text ?? '',
      isVisible: true,
      isLocal: true,
    });

    element.appLoaderInstance.mount(element.loaderContainer);
  }

  if (!element.contains(element.loaderContainer)) {
    element.loaderOriginalPosition = element.style.position;
    element.style.position = 'relative';
    element.appendChild(element.loaderContainer);
  }
};

const directive: Directive<HTMLElementExtended, LoaderOptions> = {
  mounted(element, bindings) {
    if (bindings.value.isLoading) {
      mountLoader(element, bindings);
    }
  },
  updated(element, bindings) {
    if (!bindings.value.isLoading) {
      unmountLoader(element);
    } else {
      mountLoader(element, bindings);
    }
  },
  unmounted(element) {
    unmountLoader(element);
  },
};

export { directive as LoaderDirective };
