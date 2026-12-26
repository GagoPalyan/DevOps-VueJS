import { toRaw } from 'vue';
import type * as monaco from 'monaco-editor';
import type { MonacoCodeEditor } from '../useMonacoEditors';
import type {
  ChangedLineMergeUnit,
  LineMergeUnit,
  MissingLineMergeUnit,
  NewLineMergeUnit,
  TrackedLineWidget,
  UseLineMergeViewReturn,
} from './types';
import { LineMergeUnitKind } from './types';
import {
  LINE_MERGE_EDIT_SOURCE,
  LINE_MERGE_WIDGET_CLASS,
  LINE_MERGE_WIDGET_ICONS,
  LINE_MERGE_WIDGET_ID_PREFIX,
} from './constants';
import { decomposeLineChange } from './utils';

const buildLineRange = (
  startLineNumber: number,
  startColumn: number,
  endLineNumber: number,
  endColumn: number,
): monaco.IRange => ({ startLineNumber, startColumn, endLineNumber, endColumn });

const createLineMergeWidget = (
  lineNumber: number,
  kind: LineMergeUnitKind,
  topOffset: number,
  onClick: () => void,
): monaco.editor.IContentWidget => {
  const widgetIdentifier = `${LINE_MERGE_WIDGET_ID_PREFIX}-${lineNumber}-${window.crypto.randomUUID()}`;

  const widgetDomNode = document.createElement('div');
  widgetDomNode.className = `${LINE_MERGE_WIDGET_CLASS} ${LINE_MERGE_WIDGET_CLASS}--${kind}`;
  widgetDomNode.innerHTML = LINE_MERGE_WIDGET_ICONS[kind];
  if (topOffset !== 0) {
    widgetDomNode.style.marginTop = `${topOffset}px`;
  }

  widgetDomNode.onmousedown = (event: MouseEvent): void => {
    event.stopPropagation();
  };

  widgetDomNode.onclick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  };

  return {
    getId: (): string => widgetIdentifier,
    getDomNode: (): HTMLElement => widgetDomNode,
    allowEditorOverflow: true,
    getPosition: (): monaco.editor.IContentWidgetPosition => ({
      position: { lineNumber, column: 1 },
      preference: [0],
    }),
  };
};

const useLineMergeView = (): UseLineMergeViewReturn => {
  let originalEditor: MonacoCodeEditor | null = null;
  let modifiedEditor: MonacoCodeEditor | null = null;
  let trackedWidgets: TrackedLineWidget[] = [];

  const initLineMergeView = (original: MonacoCodeEditor, modified: MonacoCodeEditor): void => {
    originalEditor = toRaw(original);
    modifiedEditor = toRaw(modified);
  };

  const buildLineMergeUnits = (changes: monaco.editor.ILineChange[]): LineMergeUnit[] => {
    const original = originalEditor;
    const modified = modifiedEditor;
    if (!original || !modified) return [];

    return changes.flatMap(change => decomposeLineChange(change, original, modified));
  };

  const clearLineMergeWidgets = (): void => {
    trackedWidgets.forEach(({ editor, widget }) => {
      try {
        editor.removeContentWidget(widget);
      } catch {}
    });
    trackedWidgets = [];
  };

  const executeModifiedEdit = (range: monaco.IRange, text: string): void => {
    modifiedEditor?.executeEdits(LINE_MERGE_EDIT_SOURCE, [{ range, text }]);
  };

  const applyChangedUnit = (unit: ChangedLineMergeUnit): void => {
    const originalModel = originalEditor?.getModel();
    const modifiedModel = modifiedEditor?.getModel();
    if (!originalModel || !modifiedModel) return;

    executeModifiedEdit(
      buildLineRange(
        unit.modifiedLine,
        1,
        unit.modifiedLine,
        modifiedModel.getLineMaxColumn(unit.modifiedLine),
      ),
      originalModel.getLineContent(unit.originalLine),
    );
  };

  const applyMissingUnit = (unit: MissingLineMergeUnit): void => {
    const originalModel = originalEditor?.getModel();
    const modifiedModel = modifiedEditor?.getModel();
    if (!originalModel || !modifiedModel) return;

    const lineContent = originalModel.getLineContent(unit.originalLine);
    const endOfLine = modifiedModel.getEOL();

    if (unit.insertAfterModifiedLine === 0) {
      executeModifiedEdit(buildLineRange(1, 1, 1, 1), `${lineContent}${endOfLine}`);
      return;
    }

    const anchorMaxColumn = modifiedModel.getLineMaxColumn(unit.insertAfterModifiedLine);
    executeModifiedEdit(
      buildLineRange(
        unit.insertAfterModifiedLine,
        anchorMaxColumn,
        unit.insertAfterModifiedLine,
        anchorMaxColumn,
      ),
      `${endOfLine}${lineContent}`,
    );
  };

  const applyNewUnit = (unit: NewLineMergeUnit): void => {
    const modifiedModel = modifiedEditor?.getModel();
    if (!modifiedModel) return;

    const lineCount = modifiedModel.getLineCount();

    if (unit.modifiedLine < lineCount) {
      executeModifiedEdit(buildLineRange(unit.modifiedLine, 1, unit.modifiedLine + 1, 1), '');
      return;
    }

    if (lineCount > 1) {
      executeModifiedEdit(
        buildLineRange(
          unit.modifiedLine - 1,
          modifiedModel.getLineMaxColumn(unit.modifiedLine - 1),
          unit.modifiedLine,
          modifiedModel.getLineMaxColumn(unit.modifiedLine),
        ),
        '',
      );
      return;
    }

    executeModifiedEdit(buildLineRange(1, 1, 1, modifiedModel.getLineMaxColumn(1)), '');
  };

  const applyUnit = (unit: LineMergeUnit): void => {
    switch (unit.kind) {
      case LineMergeUnitKind.Changed:
        applyChangedUnit(unit);
        break;

      case LineMergeUnitKind.Missing:
        applyMissingUnit(unit);
        break;

      case LineMergeUnitKind.New:
        applyNewUnit(unit);
        break;

      default:
        break;
    }
  };

  const handleWidgetClick = (unit: LineMergeUnit): void => {
    clearLineMergeWidgets();
    applyUnit(unit);
  };

  const renderLineMergeWidgets = (units: LineMergeUnit[]): void => {
    clearLineMergeWidgets();
    const original = originalEditor;
    const modified = modifiedEditor;
    const modifiedModel = modified?.getModel();
    if (!original || !modified || !modifiedModel) return;

    const lineCount = modifiedModel.getLineCount();

    units.forEach(unit => {
      const isMissing = unit.kind === LineMergeUnitKind.Missing;

      let lineNumber: number;
      let topOffset = 0;

      if (isMissing) {
        lineNumber = Math.min(unit.insertAfterModifiedLine + 1, lineCount);
        topOffset =
          original.getTopForLineNumber(unit.originalLine) -
          modified.getTopForLineNumber(lineNumber);
      } else {
        lineNumber = unit.modifiedLine;
      }

      if (lineNumber < 1 || lineNumber > lineCount) return;

      const widget = createLineMergeWidget(lineNumber, unit.kind, topOffset, () =>
        handleWidgetClick(unit),
      );
      modified.addContentWidget(widget);
      trackedWidgets.push({ widget, editor: modified });
    });
  };

  return { initLineMergeView, buildLineMergeUnits, renderLineMergeWidgets, clearLineMergeWidgets };
};

export { useLineMergeView };
