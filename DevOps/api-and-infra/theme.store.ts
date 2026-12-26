import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { usePrimeVue } from 'primevue/config';
import { ThemeEnum } from '@/types';
import { THEME_PATH } from './constants';

export const useThemeStore = defineStore('theme', () => {
  const PrimeVue = usePrimeVue();

  const isThemeLoading = ref<boolean>(false);
  const isInitTheme = ref<boolean>(false);
  const theme = ref<ThemeEnum>(ThemeEnum.LIGHT);

  const isThemeLight = computed<boolean>(() => theme.value === ThemeEnum.LIGHT);
  const inverseTheme = computed<ThemeEnum>(() =>
    theme.value === ThemeEnum.LIGHT ? ThemeEnum.DARK : ThemeEnum.LIGHT,
  );

  const applyPrimeVueTheme = (): void => {
    isThemeLoading.value = true;
    PrimeVue.changeTheme(
      THEME_PATH[inverseTheme.value],
      THEME_PATH[theme.value],
      'theme-link',
      () => {
        isThemeLoading.value = false;
      },
    );
  };

  const toggleTheme = (): void => {
    theme.value = inverseTheme.value;
    applyPrimeVueTheme();
  };

  const loadFonts = (): Promise<void> => {
    return new Promise(resolve => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => resolve());
      } else {
        resolve();
      }
    });
  };

  const setTheme = (payload: ThemeEnum): void => {
    const existingThemeLink = document.getElementById('theme-link') as HTMLLinkElement;

    if (!existingThemeLink) {
      const newThemeLink = document.createElement('link');
      newThemeLink.id = 'theme-link';
      newThemeLink.rel = 'stylesheet';
      newThemeLink.href = THEME_PATH[payload];

      newThemeLink.onload = async (): Promise<void> => {
        theme.value = payload;
        applyPrimeVueTheme();
        await loadFonts();
        isInitTheme.value = true;
      };

      document.head.appendChild(newThemeLink);
    } else {
      theme.value = payload;
      applyPrimeVueTheme();
    }
  };

  return {
    theme,
    isThemeLight,
    isInitTheme,
    setTheme,
    toggleTheme,
    isThemeLoading,
  };
});
