import { useToast as usePrimeToast } from 'primevue/usetoast';
import type { IconOptions, IconProps, IconColorsVariant } from '@/components/Icon';
import type { ToastMessage } from '@/components/Toast/types';
import { ColorVariantsEnum } from '@/enums/common';
import { IconName } from '@/icons/types';
import { ToastServiceMethod, PrimeToastSeverity, UseToastMethod } from './types';
import { DEFAULT_TOAST_LIFE_MS } from './constants';

const activeToastKeys = new Set<string>();
const undoCallbacks = new Map<string, () => void>();

const releaseToastKey = (key: string): void => {
  activeToastKeys.delete(key);
  undoCallbacks.delete(key);
};

const triggerUndo = (message: ToastMessage): void => {
  const key = message.data?.dedupeKey;
  if (key) {
    undoCallbacks.get(key)?.();
    undoCallbacks.delete(key);
  }
};

const getIconWithBackground = (name: IconName, variant: IconColorsVariant): IconOptions => ({
  name,
  variant,
  backgroundSize: 'lg',
});

const useToast = (): UseToastMethod => {
  const toast = usePrimeToast();

  const addToast = (severity: PrimeToastSeverity, iconProps?: IconProps['icon']): ToastServiceMethod => {
    return (summary: string, life?: number, onUndo?: () => void): void => {
      const resolvedLife = life ?? DEFAULT_TOAST_LIFE_MS;
      const dedupeKey = `${severity}:${summary.trim()}`;

      if (activeToastKeys.has(dedupeKey)) {
        return;
      }
      activeToastKeys.add(dedupeKey);
      setTimeout(() => releaseToastKey(dedupeKey), resolvedLife);

      if (onUndo) {
        undoCallbacks.set(dedupeKey, onUndo);
      }

      const message: ToastMessage = {
        severity,
        summary,
        life: resolvedLife,
        data: { iconProps, dedupeKey, showUndo: !!onUndo },
      };

      toast.add(message);
    };
  };

  return {
    negative: addToast('error', getIconWithBackground('close', ColorVariantsEnum.NEGATIVE)),
    positive: addToast('success', getIconWithBackground('check', ColorVariantsEnum.POSITIVE)),
    info: addToast('secondary', getIconWithBackground('about', ColorVariantsEnum.INFO)),
    notice: addToast('warn', getIconWithBackground('exclamationmark-triangle', ColorVariantsEnum.NOTICE)),
    base: addToast('info', getIconWithBackground('about', ColorVariantsEnum.NEUTRAL)),
  };
};

export { useToast, triggerUndo };
