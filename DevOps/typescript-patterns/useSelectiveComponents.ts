import { computed, type Ref, ref } from 'vue';
import type { UseSelectiveComponentsReturn } from '@/composables/selectiveComponents/types';

export const useSelectiveComponents = <T extends { id: number }>(
  components: Ref<T[] | null>,
  isAddAllInit: Ref<boolean>,
  selectedComponentsInit: Ref<number[]>,
  totalCount?: Ref<number>,
): UseSelectiveComponentsReturn<T> => {
  const isAddAll = ref<boolean>(isAddAllInit.value ?? false);
  const selectedComponents = ref<number[]>(selectedComponentsInit.value ?? []);

  const selectedComponentsNode = computed<number[]>(() => {
    if (!isAddAll.value) {
      return selectedComponents.value;
    }

    if (!components.value) {
      return [];
    }

    return components.value
      .filter(({ id }) => !selectedComponents.value.includes(id))
      .map(({ id }) => id);
  });

  const isAddAllNode = computed<boolean>(() => {
    if (!isAddAll.value) {
      return false;
    }
    return !selectedComponents.value.length;
  });

  const toggleAddAll = (modelValue: boolean): void => {
    isAddAll.value = !modelValue;
    if (!isAddAll.value) {
      selectedComponents.value = [];
      isAddAll.value = true;
      return;
    }

    if (selectedComponents.value.length) {
      selectedComponents.value = [];
    } else {
      isAddAll.value = false;
    }
  };

  const handleSelect = (component: T): void => {
    const selectedComponentsCopy = [...selectedComponents.value];
    const index = selectedComponentsCopy.indexOf(component.id);

    if (index === -1) {
      selectedComponentsCopy.push(component.id);
    } else {
      selectedComponentsCopy.splice(index, 1);
    }

    selectedComponents.value = selectedComponentsCopy;

    if (
      isAddAll.value &&
      totalCount?.value &&
      selectedComponents.value.length >= totalCount.value
    ) {
      isAddAll.value = false;
      selectedComponents.value = [];
    }
  };

  return {
    selectedComponents,
    selectedComponentsNode,
    isAddAllNode,
    isAddAll,
    toggleAddAll,
    handleSelect,
  };
};
