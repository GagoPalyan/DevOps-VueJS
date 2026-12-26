import { type Directive, type DirectiveBinding } from 'vue';
import type { HTMLElementExtended, SkeletonOptions } from './types';

const unmountSkeleton = (element: HTMLElementExtended): void => {
  if (element.skeletonContainer) {
    element.skeletonContainer.remove();
    element.skeletonContainer = null;
  }

  element.style.position = element.skeletonOriginalPosition ?? '';
  element.skeletonOriginalPosition = null;

  element.style.height = element.skeletonOriginalHeight ?? '';
  element.skeletonOriginalHeight = null;

  element.style.width = element.skeletonOriginalWidth ?? '';
  element.skeletonOriginalWidth = null;
};

const mountSkeleton = (element: HTMLElementExtended, bindings: DirectiveBinding<SkeletonOptions>): void => {
  if (!element.skeletonContainer) {
    const { shape = 'rectangle', borderRadius, animation = 'wave' } = bindings.value;

    const skeleton = document.createElement('div');
    skeleton.className = [
      'p-skeleton',
      'p-component',
      shape === 'circle' && 'p-skeleton-circle',
      animation === 'none' && 'p-skeleton-none',
    ]
      .filter(Boolean)
      .join(' ');
    skeleton.style.cssText = 'width: 100%; height: 100%;';

    if (borderRadius) {
      skeleton.style.borderRadius = borderRadius;
    }

    element.skeletonContainer = document.createElement('div');
    element.skeletonContainer.style.cssText = 'position: absolute; inset: 0; z-index: 10; transform: translateZ(0);';
    element.skeletonContainer.appendChild(skeleton);
  }

  if (!element.contains(element.skeletonContainer)) {
    element.skeletonOriginalPosition = element.style.position;
    element.style.position = 'relative';

    if (bindings.value.height) {
      element.skeletonOriginalHeight = element.style.height;
      element.style.height = bindings.value.height;
    }

    if (bindings.value.width) {
      element.skeletonOriginalWidth = element.style.width;
      element.style.width = bindings.value.width;
    }

    element.appendChild(element.skeletonContainer);
  }
};

const directive: Directive<HTMLElementExtended, SkeletonOptions> = {
  mounted(element, bindings) {
    if (bindings.value.isLoading) {
      mountSkeleton(element, bindings);
    }
  },
  updated(element, bindings) {
    if (!bindings.value.isLoading) {
      unmountSkeleton(element);
    } else {
      mountSkeleton(element, bindings);
    }
  },
  unmounted(element) {
    unmountSkeleton(element);
  },
};

export { directive as SkeletonDirective };
