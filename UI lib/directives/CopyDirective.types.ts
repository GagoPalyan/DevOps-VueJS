import type { VNode } from 'vue';

type CopyClickHandler = () => Promise<void>;

interface HTMLElementExtended extends HTMLElement {
  originalText?: string;
  copyIconContainer?: HTMLSpanElement | null;
  copyIconVNode?: VNode | null;
  copyClickHandler?: CopyClickHandler;
}

export type { CopyClickHandler, HTMLElementExtended };
