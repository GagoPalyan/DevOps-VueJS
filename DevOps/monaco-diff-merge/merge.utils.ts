import * as monaco from 'monaco-editor';
import type { MergeActionParams, MergeContext } from '../types';
import { DiffSideEnum } from '../../../types';

const getLeadingWhitespaceCount = (lineText: string): number => {
  return lineText.match(/^\s*/)?.[0].length ?? 0;
};

const isSingleLineXmlElement = (lineText: string): boolean => {
  const trimmedLine = lineText.trim();
  const isSelfClosing = trimmedLine.endsWith('/>');
  const hasInlineClosingTag = trimmedLine.includes('</') && !trimmedLine.startsWith('</');
  return isSelfClosing || hasInlineClosingTag;
};

const startsWithXmlDeclaration = (model: monaco.editor.ITextModel): boolean => {
  if (model.getLineCount() === 0) return false;
  return model.getLineContent(1).trim().startsWith('<?xml');
};

const getDefaultInsertLineNumber = (model: monaco.editor.ITextModel): number => {
  return startsWithXmlDeclaration(model) ? 2 : 1;
};

const isLineNumberInModelRange = (model: monaco.editor.ITextModel, lineNumber: number): boolean => {
  return lineNumber >= 1 && lineNumber <= model.getLineCount();
};

const createFullLineRange = (model: monaco.editor.ITextModel, lineNumber: number): monaco.Range => {
  return new monaco.Range(lineNumber, 1, lineNumber, model.getLineMaxColumn(lineNumber));
};

const findXmlBlockEndLineNumber = (params: {
  model: monaco.editor.ITextModel;
  startLineNumber: number;
  startIndentation: number;
}): number => {
  const { model, startLineNumber, startIndentation } = params;

  const totalLineCount = model.getLineCount();
  let endLineNumber = startLineNumber;

  for (
    let currentLineNumber = startLineNumber + 1;
    currentLineNumber <= totalLineCount;
    currentLineNumber += 1
  ) {
    const currentLineText = model.getLineContent(currentLineNumber);
    const trimmedCurrentLine = currentLineText.trim();

    if (trimmedCurrentLine) {
      const currentIndentation = getLeadingWhitespaceCount(currentLineText);

      if (currentIndentation <= startIndentation) {
        const isClosingTagLine = trimmedCurrentLine.startsWith('</');
        return isClosingTagLine ? currentLineNumber : currentLineNumber - 1;
      }
    }

    endLineNumber = currentLineNumber;
  }

  return endLineNumber;
};

const getXmlBlockRangeFromModel = (
  model: monaco.editor.ITextModel,
  startLineNumber: number,
): monaco.Range | null => {
  if (!isLineNumberInModelRange(model, startLineNumber)) {
    return null;
  }

  const startLineText = model.getLineContent(startLineNumber);

  if (isSingleLineXmlElement(startLineText)) {
    return createFullLineRange(model, startLineNumber);
  }

  const startIndentation = getLeadingWhitespaceCount(startLineText);
  const endLineNumber = findXmlBlockEndLineNumber({
    model,
    startLineNumber,
    startIndentation,
  });

  return new monaco.Range(startLineNumber, 1, endLineNumber, model.getLineMaxColumn(endLineNumber));
};

const getTextFromRange = (model: monaco.editor.ITextModel, range: monaco.Range): string => {
  return model.getValueInRange(range);
};

const createInsertionRange = (insertLineNumber: number): monaco.Range => {
  return new monaco.Range(insertLineNumber, 1, insertLineNumber, 1);
};

const findVisualIndexForTargetLine = (
  targetLineNumbersMap: Array<number | null>,
  targetRawLineNumber: number,
): number | null => {
  const visualIndex = targetLineNumbersMap.indexOf(targetRawLineNumber);
  return visualIndex === -1 ? null : visualIndex;
};

const findNextMappedSourceRawLine = (
  sourceLineNumbersMap: Array<number | null>,
  fromVisualIndex: number,
): number | null => {
  for (
    let visualIndex = fromVisualIndex + 1;
    visualIndex < sourceLineNumbersMap.length;
    visualIndex += 1
  ) {
    const sourceRawLineNumber = sourceLineNumbersMap[visualIndex];
    if (typeof sourceRawLineNumber === 'number') return sourceRawLineNumber;
  }
  return null;
};

const findPreviousMappedSourceRawLine = (
  sourceLineNumbersMap: Array<number | null>,
  fromVisualIndex: number,
): number | null => {
  for (let visualIndex = fromVisualIndex - 1; visualIndex >= 0; visualIndex -= 1) {
    const sourceRawLineNumber = sourceLineNumbersMap[visualIndex];
    if (typeof sourceRawLineNumber === 'number') return sourceRawLineNumber;
  }
  return null;
};

const getInsertLineAfterXmlBlock = (
  sourceModel: monaco.editor.ITextModel,
  neighborStartRawLineNumber: number,
): number => {
  const neighborBlockRange = getXmlBlockRangeFromModel(sourceModel, neighborStartRawLineNumber);
  return neighborBlockRange ? neighborBlockRange.endLineNumber + 1 : neighborStartRawLineNumber + 1;
};

const buildInsertLineNumberByAlignment = (params: {
  targetRawLineNumber: number;
  sourceLineNumbersMap: Array<number | null>;
  targetLineNumbersMap: Array<number | null>;
  sourceModel: monaco.editor.ITextModel;
}): number => {
  const { targetRawLineNumber, sourceLineNumbersMap, targetLineNumbersMap, sourceModel } = params;

  const targetVisualIndex = findVisualIndexForTargetLine(targetLineNumbersMap, targetRawLineNumber);
  if (targetVisualIndex == null) {
    return getDefaultInsertLineNumber(sourceModel);
  }

  const nextSourceRawLineNumber = findNextMappedSourceRawLine(
    sourceLineNumbersMap,
    targetVisualIndex,
  );
  if (nextSourceRawLineNumber != null) {
    return nextSourceRawLineNumber;
  }

  const previousSourceRawLineNumber = findPreviousMappedSourceRawLine(
    sourceLineNumbersMap,
    targetVisualIndex,
  );
  if (previousSourceRawLineNumber != null) {
    return getInsertLineAfterXmlBlock(sourceModel, previousSourceRawLineNumber);
  }

  return getDefaultInsertLineNumber(sourceModel);
};

const createReplaceBlockEditOperation = (
  context: MergeContext,
  sourceStartLineNumber: number,
  targetStartLineNumber: number,
): monaco.editor.IIdentifiedSingleEditOperation | null => {
  const sourceBlockRange = getXmlBlockRangeFromModel(context.sourceModel, sourceStartLineNumber);
  const targetBlockRange = getXmlBlockRangeFromModel(context.targetModel, targetStartLineNumber);

  if (!sourceBlockRange || !targetBlockRange) {
    return null;
  }

  return {
    range: sourceBlockRange,
    text: getTextFromRange(context.targetModel, targetBlockRange),
    forceMoveMarkers: true,
  };
};

const createInsertBlockEditOperation = (
  context: MergeContext,
  targetStartLineNumber: number,
  sourceLineNumbersMap: Array<number | null>,
  targetLineNumbersMap: Array<number | null>,
): monaco.editor.IIdentifiedSingleEditOperation | null => {
  const targetBlockRange = getXmlBlockRangeFromModel(context.targetModel, targetStartLineNumber);

  if (!targetBlockRange) {
    return null;
  }

  const insertLineNumber = buildInsertLineNumberByAlignment({
    targetRawLineNumber: targetStartLineNumber,
    sourceLineNumbersMap,
    targetLineNumbersMap,
    sourceModel: context.sourceModel,
  });

  const blockText = getTextFromRange(context.targetModel, targetBlockRange);
  const insertedText = insertLineNumber > 1 ? `\n${blockText}` : `${blockText}\n`;

  return {
    range: createInsertionRange(insertLineNumber),
    text: insertedText,
    forceMoveMarkers: true,
  };
};

const createRemoveBlockEditOperation = (
  context: MergeContext,
  sourceStartLineNumber: number,
): monaco.editor.IIdentifiedSingleEditOperation | null => {
  const sourceBlockRange = getXmlBlockRangeFromModel(context.sourceModel, sourceStartLineNumber);

  if (!sourceBlockRange) {
    return null;
  }

  return {
    range: sourceBlockRange,
    text: '',
    forceMoveMarkers: true,
  };
};

const applyEditOperationsToModel = (
  model: monaco.editor.ITextModel,
  editOperations: monaco.editor.IIdentifiedSingleEditOperation[],
): void => {
  if (editOperations.length === 0) return;
  model.pushEditOperations([], editOperations, () => null);
};

const applyOperationToSourceAndReturn = (
  context: MergeContext,
  operation: monaco.editor.IIdentifiedSingleEditOperation | null,
  fallbackValue: string,
): string => {
  if (!operation) return fallbackValue;
  applyEditOperationsToModel(context.sourceModel, [operation]);
  return context.sourceModel.getValue();
};

const resolveRawLinesForChanged = (
  params: MergeActionParams,
): { rawSourceLine: number; rawTargetLine: number } | null => {
  const clickedViewLineNumber = params.clickedViewLine;
  const clickedOnSourceSide = params.clickedSide === DiffSideEnum.SOURCE;

  if (typeof clickedViewLineNumber !== 'number' || !clickedOnSourceSide) {
    const sourceRawLineNumber = params.changeItem.sourceLine;
    const targetRawLineNumber = params.changeItem.targetLine;

    if (typeof sourceRawLineNumber !== 'number' || typeof targetRawLineNumber !== 'number') {
      return null;
    }

    return { rawSourceLine: sourceRawLineNumber, rawTargetLine: targetRawLineNumber };
  }

  const visualIndex = clickedViewLineNumber - 1;
  const mappedSourceRawLineNumber = params.sourceLineNumbersMap[visualIndex];
  const mappedTargetRawLineNumber = params.targetLineNumbersMap[visualIndex];

  if (
    typeof mappedSourceRawLineNumber !== 'number' ||
    typeof mappedTargetRawLineNumber !== 'number'
  ) {
    return null;
  }

  return { rawSourceLine: mappedSourceRawLineNumber, rawTargetLine: mappedTargetRawLineNumber };
};

export {
  getXmlBlockRangeFromModel,
  buildInsertLineNumberByAlignment,
  createReplaceBlockEditOperation,
  createInsertBlockEditOperation,
  createRemoveBlockEditOperation,
  applyOperationToSourceAndReturn,
  resolveRawLinesForChanged,
};
