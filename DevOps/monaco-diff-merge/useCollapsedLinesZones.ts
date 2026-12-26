import { ref, onBeforeUnmount } from 'vue';
import type { MonacoCodeEditor } from '..';
import type {
  CollapsedSection,
  UseCollapsedLinesZonesOptions,
  UseCollapsedLinesZonesReturn,
} from './types';
import {
  COLLAPSED_CONTEXT_EXPAND_STEP,
  COLLAPSED_DEFAULT_CONTEXT_LINES,
  COLLAPSED_EXPAND_BUTTON_SELECTOR,
  COLLAPSED_MAX_FILE_CONTEXT,
  COLLAPSED_ZONE_CLASS,
  COLLAPSED_ZONE_HEIGHT,
} from './constants';
import {
  attachExpandButtonHandlers,
  canExpandSection,
  expandContextLines,
  getCollapsedZoneLineNumber,
  getZoneContent,
  prepareLineMaps,
  resolvePathsToExpand,
} from './utils';

const useCollapsedLinesZones = (
  options?: UseCollapsedLinesZonesOptions,
): UseCollapsedLinesZonesReturn => {
  const zonesByEditor = ref<Map<MonacoCodeEditor, string[]>>(new Map());
  const zoneHandlerMap = ref<Map<HTMLButtonElement, (event: Event) => void>>(new Map());

  const createZoneElement = (linesCount: number, onExpand?: () => void): HTMLElement => {
    const element = document.createElement('div');
    element.className = COLLAPSED_ZONE_CLASS;
    const hasExpandButton = Boolean(onExpand);

    element.innerHTML = getZoneContent(linesCount, hasExpandButton);

    if (hasExpandButton && onExpand) {
      const button = element.querySelector(COLLAPSED_EXPAND_BUTTON_SELECTOR) as HTMLButtonElement;
      if (button) {
        attachExpandButtonHandlers(button, onExpand, zoneHandlerMap.value);
      }
    }
    return element;
  };

  const clearCollapsedLinesZones = (editor: MonacoCodeEditor): void => {
    if (!editor) return;
    const existingIds = zonesByEditor.value.get(editor) || [];

    try {
      editor.changeViewZones(accessor => {
        existingIds.forEach(zoneId => {
          try {
            accessor.removeZone(zoneId);
          } catch (e) {}
        });
      });
    } catch (error) {}

    zonesByEditor.value.delete(editor);
  };

  const handleExpandSection = (
    sectionIndex: number,
    collapsedSections?: CollapsedSection[],
  ): void => {
    if (!options || !collapsedSections) return;

    const { changes, contextLinesByPath, defaultContextLines, onExpand } = options;

    if (!canExpandSection(collapsedSections, changes.value)) return;

    const section = collapsedSections[sectionIndex];

    const paths = resolvePathsToExpand({
      sectionIndex,
      section,
      sectionsCount: collapsedSections.length,
      changes: changes.value,
    });

    const result = expandContextLines({
      paths,
      contextLinesByPath: contextLinesByPath.value,
      defaultContextLines: defaultContextLines.value,
      step: COLLAPSED_CONTEXT_EXPAND_STEP,
    });

    if (!result.wasChanged) return;

    contextLinesByPath.value = result.nextContextLinesByPath;
    defaultContextLines.value = result.nextDefaultContextLines;
    onExpand?.();
  };

  const addCollapsedLinesZones = (
    editor: MonacoCodeEditor,
    collapsedSections: CollapsedSection[],
    visibleLinesMap: Array<number | null>,
  ): void => {
    clearCollapsedLinesZones(editor);
    if (!collapsedSections.length) return;

    const { visibleLineToEditorLine, totalVisibleLines } = prepareLineMaps(visibleLinesMap);

    const newZoneIds: string[] = [];

    collapsedSections.forEach((section, sectionIndex) => {
      if (section.linesCount <= 0) return;

      const editorLineNumber = getCollapsedZoneLineNumber(
        section,
        visibleLineToEditorLine,
        totalVisibleLines,
      );

      const handleExpand = options
        ? (): void => handleExpandSection(sectionIndex, collapsedSections)
        : undefined;

      const domNode = createZoneElement(section.linesCount, handleExpand);

      editor.changeViewZones(accessor => {
        const zoneId = accessor.addZone({
          afterLineNumber: editorLineNumber,
          heightInPx: COLLAPSED_ZONE_HEIGHT,
          domNode,
        });
        newZoneIds.push(zoneId);
      });
    });

    zonesByEditor.value.set(editor, newZoneIds);
  };

  const clearAllHandlers = (): void => {
    zoneHandlerMap.value.forEach((handler, button) => {
      button.removeEventListener('click', handler);
    });
    zoneHandlerMap.value.clear();
  };

  const expandAll = (): void => {
    const { contextLinesByPath, defaultContextLines, onExpand } = options || {};
    if (!contextLinesByPath || !defaultContextLines) return;

    contextLinesByPath.value = {};
    defaultContextLines.value = COLLAPSED_MAX_FILE_CONTEXT;

    onExpand?.();
  };

  const collapseAll = (): void => {
    const { contextLinesByPath, defaultContextLines, onExpand } = options || {};
    if (!contextLinesByPath || !defaultContextLines) return;

    contextLinesByPath.value = {};
    defaultContextLines.value = COLLAPSED_DEFAULT_CONTEXT_LINES;

    onExpand?.();
  };

  onBeforeUnmount(() => {
    clearAllHandlers();
    zonesByEditor.value.clear();
  });

  return {
    addCollapsedLinesZones,
    clearCollapsedLinesZones,
    expandAll,
    collapseAll,
  };
};

export { useCollapsedLinesZones };
