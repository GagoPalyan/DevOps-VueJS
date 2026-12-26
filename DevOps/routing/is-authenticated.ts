import { useAuthStore } from '@/stores/core/auth';
import type { NavigationGuard } from 'vue-router';

const isAuthenticatedGuard: NavigationGuard = (to, from, next) => {
  const authStore = useAuthStore();

  if (typeof to.name === 'string' && to.name.startsWith('auth')) {
    return next();
  }

  if (!authStore.isAuthenticated) {
    return next({
      name: 'auth-loading',
      query: {
        redirectTo: to.fullPath,
      },
    });
  }

  return next();
};

export default isAuthenticatedGuard;
