<template>
  <div class="p-datatable">
    <div v-if="slots['filters']" class="p-datatable-header">
      <slot name="filters" />
    </div>
    <DataTable
      v-if="isShowTable"
      :value="props.items"
      :row-class="getBodyRowClass"
      :loading="props.isLoading"
      :pt="{
        table: {
          class: props.pagination ? 'p-datatable-table-with-footer' : undefined,
        },
      }"
      scrollable
      @row-click="emit('row-click', $event.data)"
    >
      <slot />
      <Column
        v-for="(column, index) of props.columns"
        :key="column.field"
        :field="column.field"
        :frozen="index === 0"
        :pt="{
          root: {
            style: getColumnWidth(column),
          },
        }"
      >
        <template
          v-if="column.field && slots[column.field]"
          #body="slotProps: { data: T; field: string }"
        >
          <slot
            :data="slotProps.data"
            :field="slotProps.field"
            :name="slotProps.field"
          ></slot>
        </template>

        <template v-if="column.header && column.field" #header>
          <div class="p-column-header-content-sort">
            <slot :data="column.header" name="column-header">
              <span v-tooltip.bottom="column.tooltip" class="p-column-title">
                {{ column.header }}
              </span>
            </slot>
            <IconVerticalChevronSelector
              v-if="!column.isHideSort"
              class="p-column-icon"
              :sort-state="
                sorting?.column === column.field
                  ? sorting?.sortOrder
                  : undefined
              "
              @click="handleSortClick(column)"
            />
          </div>
        </template>
      </Column>

      <Column
        v-if="slots['action-column']"
        :pt="{
          root: {
            class: 'p-datatable-action-column',
            style: {
              width: '0px',
            },
          },
        }"
        frozen
        align-frozen="right"
      >
        <template #body="slotProps: { data: T }">
          <slot :data="slotProps.data" name="action-column"></slot>
        </template>
      </Column>

      <template v-if="props.pagination" #footer>
        <Paginator
          class="p-datatable-footer-content"
          v-bind="props.pagination"
          @update:page="handlePageChange"
          @update:rows-per-page="handleRowsChange"
        />
      </template>
      <template #empty>
        <slot name="empty-data">No items found.</slot>
      </template>

      <template #loading>
        <div class="p-datatable-loader">
          <slot name="loading">
            <Loader is-visible is-local :text="props.loadingText" />
          </slot>
        </div>
      </template>
    </DataTable>
    <template v-else>
      <div
        v-loader="{ isLoading: props.isLoading, text: props.loadingText }"
        class="p-datatable__empty-state"
      >
        <slot name="empty-card">
          <EmptyCard icon="code" title="Nothing to display" />
        </slot>
      </div>
    </template>
  </div>
</template>

<script
  setup
  lang="ts"
  generic="T = Record<string, unknown>, C extends string = string"
>
import { computed, CSSProperties, shallowRef, useSlots, watch } from "vue";
import Column from "primevue/column";
import DataTable from "primevue/datatable";
import IconVerticalChevronSelector from "@/icons/IconVerticalChevronSelector.vue";
import { Loader } from "@/components/Loader";
import { EmptyCard } from "@/components/EmptyCard";
import { Paginator, PaginatorProps } from "@/components/Paginator";
import type {
  DataTableColumn,
  DataTableProps,
  DataTableSorting,
} from "./types";
import { SortOrder } from "./types";
import { DEFAULT_PAGE } from "./constants";

const props = withDefaults(defineProps<DataTableProps<T, C>>(), {
  isClickable: false,
  isLoading: false,
});

const emit = defineEmits<{
  (event: "row-click", item: T): void;
  (event: "update:sorting", payload: DataTableSorting<C> | undefined): void;
  (event: "update:pagination", payload: PaginatorProps): void;
}>();

const slots = useSlots();
const isShowTable = shallowRef<boolean>(props.items.length > 0);

const sorting = computed<DataTableSorting<C> | undefined>({
  get: () => props.sorting,
  set: (value) => emit("update:sorting", value),
});

const getColumnWidth = (column: DataTableColumn<C>): CSSProperties => {
  const style: CSSProperties = {};

  if (column.width) {
    style.width = column.width;
  }

  if (column.maxWidth) {
    style.maxWidth = column.maxWidth;
  }

  if (column.width && !column.maxWidth) {
    style.maxWidth = column.width;
  }

  return style;
};

const handleSortClick = (column: DataTableColumn<C>): void => {
  const isSameColumn = sorting.value?.column === column.field;

  if (isSameColumn && sorting.value?.sortOrder === SortOrder.DESC) {
    sorting.value = undefined;
  } else {
    sorting.value = {
      column: column.field,
      sortOrder: isSameColumn ? SortOrder.DESC : SortOrder.ASC,
    };
  }
};

const getBodyRowClass = (): string =>
  props.isClickable ? "p-clickable-row" : "";

const handlePageChange = (page: number): void => {
  if (!props.pagination) {
    return;
  }

  emit("update:pagination", {
    ...props.pagination,
    page,
  });
};

const handleRowsChange = (rowsPerPage: number): void => {
  if (!props.pagination) {
    return;
  }

  emit("update:pagination", {
    ...props.pagination,
    rowsPerPage,
    page: DEFAULT_PAGE,
  });
};

watch(
  () => props.items,
  (newValue) => {
    if (newValue.length > 0) {
      isShowTable.value = true;
    }
  },
);
</script>
