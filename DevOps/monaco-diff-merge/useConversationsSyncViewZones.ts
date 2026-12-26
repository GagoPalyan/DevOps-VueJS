import { ref } from 'vue';
import type { ConversationZoneView, MonacoCodeEditor } from '..';
import type {
  SyncZoneEntry,
  SyncZoneSideState,
  UseConversationsSyncViewZonesOptions,
  UseConversationsSyncViewZonesReturn,
} from './types';
import { DiffSideEnum, type ConversationLines } from '../../types';
import { debounce } from '../../utils';
import { convertAbsoluteToVisibleLine } from './utils';
import {
  SYNC_VIEW_ZONE_CONVERSATION_CLASS,
  SYNC_VIEW_ZONE_LAYOUT_DEBOUNCE,
  SYNC_VIEW_ZONE_MIN_HEIGHT,
} from './constants';

const useConversationsSyncViewZones = (
  options: UseConversationsSyncViewZonesOptions,
): UseConversationsSyncViewZonesReturn => {
  const editors: Record<DiffSideEnum, MonacoCodeEditor> = {
    [DiffSideEnum.TARGET]: options.targetEditor,
    [DiffSideEnum.SOURCE]: options.sourceEditor,
  };

  const entries = new Map<number, SyncZoneEntry>();
  const zones = ref<ConversationZoneView[]>([]);

  const triggerLayoutUpdate = debounce(
    () => options.updateEditorLayout(),
    SYNC_VIEW_ZONE_LAYOUT_DEBOUNCE,
  );

  const publishZones = (): void => {
    zones.value = [...entries.values()].flatMap(entry =>
      Object.values(DiffSideEnum)
        .filter(side => entry.sides[side].hasExisting || entry.sides[side].isNew)
        .map(side => ({
          key: `${side}:${entry.absoluteLine}`,
          side,
          line: entry.absoluteLine,
          isNew: entry.sides[side].isNew,
          container: entry.sides[side].container,
          // eslint-disable-next-line @typescript-eslint/no-use-before-define
          close: (): void => closeNew(side, entry.absoluteLine),
        })),
    );
  };

  const applyZoneOffset = (side: DiffSideEnum, domNode: HTMLElement): void => {
    const zonesContainer = domNode.parentElement;
    const editorNode = editors[side].getDomNode();
    if (!zonesContainer || !editorNode) return;

    const containerRect = zonesContainer.getBoundingClientRect();
    const editorRect = editorNode.getBoundingClientRect();
    domNode.style.setProperty(
      'margin-left',
      `${editorRect.left - containerRect.left}px`,
      'important',
    );
    domNode.style.setProperty('width', `${editorRect.width}px`, 'important');
  };

  const refreshZoneOffsets = (): void => {
    entries.forEach(entry => {
      Object.values(DiffSideEnum).forEach(side => {
        applyZoneOffset(side, entry.sides[side].zone.domNode as HTMLElement);
      });
    });
  };

  const layoutDisposables = Object.values(DiffSideEnum).map(side =>
    editors[side].onDidLayoutChange(refreshZoneOffsets),
  );

  const placeEntryZones = (entry: SyncZoneEntry): void => {
    Object.values(DiffSideEnum).forEach(side => {
      const sideState = entry.sides[side];
      const visibleLine = convertAbsoluteToVisibleLine(
        entry.absoluteLine,
        options.getLineMapping(side),
      );

      editors[side].changeViewZones(accessor => {
        if (visibleLine === null) {
          if (sideState.zoneId) {
            accessor.removeZone(sideState.zoneId);
            sideState.zoneId = null;
          }
          return;
        }

        sideState.zone.afterLineNumber = visibleLine;
        sideState.zone.heightInPx = entry.height;
        if (sideState.zoneId) {
          accessor.layoutZone(sideState.zoneId);
        } else {
          sideState.zoneId = accessor.addZone(sideState.zone);
        }
      });
    });

    triggerLayoutUpdate();
  };

  const updateEntryHeight = (absoluteLine: number): void => {
    const entry = entries.get(absoluteLine);
    if (!entry) return;

    const height = Math.max(
      ...Object.values(DiffSideEnum).map(side =>
        Math.ceil(entry.sides[side].container.offsetHeight),
      ),
      SYNC_VIEW_ZONE_MIN_HEIGHT,
    );
    if (entry.height === height) return;

    entry.height = height;
    Object.values(DiffSideEnum).forEach(side => {
      const sideState = entry.sides[side];
      if (!sideState.zoneId) return;
      sideState.zone.heightInPx = height;
      editors[side].changeViewZones(accessor => accessor.layoutZone(sideState.zoneId!));
    });
    triggerLayoutUpdate();
  };

  const createSideState = (): SyncZoneSideState => {
    const domNode = document.createElement('div');
    domNode.classList.add(SYNC_VIEW_ZONE_CONVERSATION_CLASS);
    const container = document.createElement('div');
    domNode.appendChild(container);

    return {
      zoneId: null,
      zone: { afterLineNumber: 0, heightInPx: 0, domNode },
      container,
      hasExisting: false,
      isNew: false,
    };
  };

  const ensureEntry = (absoluteLine: number): SyncZoneEntry => {
    const existing = entries.get(absoluteLine);
    if (existing) return existing;

    const entry: SyncZoneEntry = {
      absoluteLine,
      height: 0,
      observer: new ResizeObserver(() => {
        const currentEntry = entries.get(absoluteLine);
        if (!currentEntry) return;
        Object.values(DiffSideEnum).forEach(side => {
          applyZoneOffset(side, currentEntry.sides[side].zone.domNode as HTMLElement);
        });
        updateEntryHeight(absoluteLine);
      }),
      sides: {
        [DiffSideEnum.TARGET]: createSideState(),
        [DiffSideEnum.SOURCE]: createSideState(),
      },
    };

    Object.values(DiffSideEnum).forEach(side =>
      entry.observer.observe(entry.sides[side].container),
    );
    entries.set(absoluteLine, entry);
    placeEntryZones(entry);

    return entry;
  };

  const isEntryEmpty = (entry: SyncZoneEntry): boolean =>
    Object.values(DiffSideEnum).every(
      side => !entry.sides[side].hasExisting && !entry.sides[side].isNew,
    );

  const removeEntry = (absoluteLine: number): void => {
    const entry = entries.get(absoluteLine);
    if (!entry) return;

    entry.observer.disconnect();
    Object.values(DiffSideEnum).forEach(side => {
      const sideState = entry.sides[side];
      editors[side].changeViewZones(accessor => {
        if (sideState.zoneId) accessor.removeZone(sideState.zoneId);
      });
    });
    entries.delete(absoluteLine);
    publishZones();
    triggerLayoutUpdate();
  };

  const closeNew = (side: DiffSideEnum, absoluteLine: number): void => {
    const entry = entries.get(absoluteLine);
    if (!entry?.sides[side].isNew) return;

    entry.sides[side].isNew = false;
    if (isEntryEmpty(entry)) {
      removeEntry(absoluteLine);
    } else {
      publishZones();
    }
  };

  const syncZones = (lines: ConversationLines): void => {
    Object.values(DiffSideEnum).forEach(side => {
      const lineSet = new Set(lines[side]);

      entries.forEach(entry => {
        const sideState = entry.sides[side];
        sideState.hasExisting = lineSet.has(entry.absoluteLine);
      });

      lineSet.forEach(absoluteLine => {
        ensureEntry(absoluteLine).sides[side].hasExisting = true;
      });
    });

    [...entries.keys()].forEach(absoluteLine => {
      if (isEntryEmpty(entries.get(absoluteLine)!)) removeEntry(absoluteLine);
    });

    publishZones();
  };

  const toggleNew = (side: DiffSideEnum, absoluteLine: number): void => {
    const entry = entries.get(absoluteLine);
    if (entry?.sides[side].isNew) {
      closeNew(side, absoluteLine);
      return;
    }

    ensureEntry(absoluteLine).sides[side].isNew = true;
    publishZones();
  };

  const refreshAllSyncZones = (): void => {
    entries.forEach(placeEntryZones);
  };

  const clearAllSyncZones = (): void => {
    [...entries.keys()].forEach(removeEntry);
    layoutDisposables.forEach(disposable => disposable.dispose());
  };

  return { zones, syncZones, toggleNew, refreshAllSyncZones, clearAllSyncZones };
};

export { useConversationsSyncViewZones };
