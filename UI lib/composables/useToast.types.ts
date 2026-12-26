import { ColorVariantsEnum } from '@/enums/common';
import { ToastMessageOptions } from 'primevue/toast';

type ToastServiceMethod = (summary: string, life?: number, onUndo?: () => void) => void;
type PrimeToastSeverity = Exclude<ToastMessageOptions['severity'], 'undefined'>;
type ToastSeverityBase =
  | ColorVariantsEnum.NEGATIVE
  | ColorVariantsEnum.POSITIVE
  | ColorVariantsEnum.INFO
  | ColorVariantsEnum.NOTICE
  | 'base';

type UseToastMethod = Record<ToastSeverityBase, ToastServiceMethod>;

export type { ToastServiceMethod, UseToastMethod, PrimeToastSeverity };
