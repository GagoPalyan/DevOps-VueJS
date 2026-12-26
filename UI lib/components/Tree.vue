<template>
  <slot name="header" />
  <Tree
    :expanded-keys="expandedKeysModel"
    :selection-keys="selectionKeys"
    :value="mappedItems"
    :loading="props.isLoading"
    selection-mode="single"
    :loading-mode="props.isLoading ? 'mask' : 'icon'"
    @node-select="onNodeSelect"
  >
    <template #default="slotProps">
      <template v-for="node in [slotProps.node as TreeItem<K, D>]" :key="node.key">
        <slot name="node" :node="node">
          <div class="tree-node">
            <div class="tree-node__content">
              <div class="tree-node__info">
                <slot name="title" :node="node">
                  <div v-truncated.tooltip="node.title" class="tree-node__title">{{ node.title }}</div>
                </slot>
                <slot v-if="node.subtitle" name="subtitle" :node="node">
                  <div v-truncated.tooltip="node.subtitle" class="tree-node__subtext">{{ node.subtitle }}</div>
                </slot>
              </div>
            </div>
            <slot v-if="node.rightIcon" name="rightIcon" :node="node">
              <div class="tree-node__right-icon-container">
                <Icon :icon="node.rightIcon" class="tree-node__right-icon" />
              </div>
            </slot>
          </div>
        </slot>
      </template>
    </template>

    <template #nodeicon="slotProps">
      <slot v-if="slotProps.node.leftIcon" name="leftIcon" :node="slotProps.node">
        <Icon :icon="slotProps.node.leftIcon" />
      </slot>
    </template>

    <template #togglericon="slotProps">
      <Icon icon="chevron-down" :class="{ 'tree-toggler--expanded': slotProps.expanded }" />
    </template>

    <template #nodetogglericon>
      <Icon icon="loader-alpha" class="p-progress-spinner-svg" />
    </template>

    <template #loadingicon>
      <Loader is-visible is-local />
    </template>
  </Tree>
</template>

<script setup lang="ts" generic="K extends string = string, D = Record<string, unknown>">
import Tree, { type TreeExpandedKeys, type TreeSelectionKeys } from 'primevue/tree';
import { Icon } from '@/components/Icon';
import { Loader } from '@/components/Loader';
import type { TreeNode } from 'primevue/treenode';
import { computed, onMounted, ref } from 'vue';
import type { TreeItem, TreeProps, MappedTreeItem } from './types';

const props = withDefaults(defineProps<TreeProps<K, D>>(), {
  isLoading: false,
  expandedKeys: () => [],
});

const emit = defineEmits<{
  (event: 'on-node-expand', payload: TreeItem<K, D>): void;
  (event: 'on-node-collapse', payload: TreeItem<K, D>): void;
  (event: 'on-node-select', payload: TreeItem<K, D>): void;
}>();

const expandedKeysModel = defineModel<TreeExpandedKeys>('expandedKeys');
const selectionKeys = ref<TreeSelectionKeys>({});

const toggleExpand = (node: TreeNode): void => {
  const item = node as TreeItem<K, D>;
  const { key } = item;
  const currentKeys = expandedKeysModel.value ?? {};
  const next = { ...currentKeys };

  if (next[key]) {
    delete next[key];
    emit('on-node-collapse', item);
  } else {
    next[key] = true;
    emit('on-node-expand', item);
  }

  expandedKeysModel.value = next;
};

const onNodeSelect = (node: TreeNode): void => {
  if (node.leaf) {
    selectionKeys.value = { [String(node.key)]: true };
    emit('on-node-select', node as TreeItem<K, D>);
    return;
  }

  selectionKeys.value = {};
  toggleExpand(node);
};

const initExpandItems = (): void => {
  if (!props.expandedKeys?.length) {
    return;
  }

  expandedKeysModel.value = Object.fromEntries(props.expandedKeys.map(key => [key, true]));
};

const mapItem = (item: TreeItem<K, D>): MappedTreeItem<K, D> => {
  const { isLoading, isLeaf, children, ...rest } = item;

  return {
    ...rest,
    loading: isLoading,
    leaf: isLeaf,
    children: children?.map(mapItem),
  };
};

const mappedItems = computed<MappedTreeItem<K, D>[]>(() => {
  return props.items.map(mapItem);
});

onMounted(initExpandItems);
</script>
