/* eslint-disable @typescript-eslint/no-explicit-any */
import { useI18n } from 'vue-i18n';
import type { AppMessages, I18nKey } from '@/types';

type TypedT = (key: I18nKey, ...args: unknown[]) => string;

type UseTypedI18nReturn = Omit<ReturnType<typeof useI18n>, 't'> & {
  t: TypedT;
};

export const useTypedI18n = (): UseTypedI18nReturn => {
  const { t: _t, ...rest } = useI18n<{ message: AppMessages }>();

  const t: TypedT = (key: I18nKey, ...args: unknown[]): string =>
    _t(key as string, ...(args as []));

  return { t, ...rest };
};
