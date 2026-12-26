import type { useTypedI18n } from '@/composables/useTypedI18n';
import type { useI18n } from 'vue-i18n';
import type { messages } from '../locales';
import type en from '../locales/en';

export type AppMessages = typeof en;
export type AppLocale = keyof typeof messages;
export type TFunction = ReturnType<typeof useI18n>['t'];
export type TypedTFunction = ReturnType<typeof useTypedI18n>['t'];

export type TranslatedFields<T, K extends keyof T> = {
  [P in keyof T]: P extends K ? string : T[P];
};

type FlattenKeys<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? FlattenKeys<T[K], `${Prefix}${K}.`>
    : `${Prefix}${K}`;
}[keyof T & string];

export type I18nKey = FlattenKeys<AppMessages>;
