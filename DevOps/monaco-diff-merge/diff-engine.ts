import { SmartXmlNodeStatusEnum, type DiffNode } from '@devops/smart-xml-diff';
import type {
	AttributeComparisonResult,
	ChangeItem,
	XmlAttributes,
	XmlBaseLines,
	XmlLineNumbersChanges,
	XmlRenderingContext,
} from './types';
import { getChildren, hasSourceNode, hasTargetNode } from './utils';
import { XML_LINES_STATUS_RULES } from './constants';

const compareAttributes = (
	sourceAttrs: XmlAttributes = {},
	targetAttrs: XmlAttributes = {},
): AttributeComparisonResult => {
	const sourceKeys = Object.keys(sourceAttrs);
	const targetKeys = Object.keys(targetAttrs);

	const allKeysSet = new Set([...sourceKeys, ...targetKeys]);
	const allKeys = Array.from(allKeysSet);

	const changedAttributes: string[] = [];

	allKeys.forEach((key) => {
		if (sourceAttrs[key] !== targetAttrs[key]) changedAttributes.push(key);
	});

	return {
		areDifferent: changedAttributes.length > 0,
		changedAttributes,
	};
};

const shouldIncludeClosingTagInChanges = (
	node: DiffNode,
	hasAttributesChanged: boolean,
): boolean => {
	if (
		node.status === SmartXmlNodeStatusEnum.DELETED ||
		node.status === SmartXmlNodeStatusEnum.ADDED
	) {
		return true;
	}

	if (hasAttributesChanged) return false;

	const children = getChildren(node);
	if (children.length) {
		const hasSource = hasSourceNode(node);
		const hasTarget = hasTargetNode(node);
		return !hasSource || !hasTarget;
	}

	return node.status === SmartXmlNodeStatusEnum.CHANGED;
};

const shouldIncludeNodeInChanges = (node: DiffNode): boolean => {
	if (node.status === SmartXmlNodeStatusEnum.UNCHANGED) return false;

	const children = getChildren(node);
	if (!children.length) return true;

	const hasSource = hasSourceNode(node);
	const hasTarget = hasTargetNode(node);
	return !hasSource || !hasTarget;
};

const getLinesByStatus = (
	status: SmartXmlNodeStatusEnum,
	sourceLineOrigin: number | null,
	targetLineOrigin: number | null,
	sourceCloseLineOrigin: number | null,
	targetCloseLineOrigin: number | null,
	isClosing: boolean,
): XmlLineNumbersChanges => {
	const baseSource = isClosing ? sourceCloseLineOrigin : sourceLineOrigin;
	const baseTarget = isClosing ? targetCloseLineOrigin : targetLineOrigin;
	const base: XmlBaseLines = {
		baseSource,
		baseTarget,
		sourceCloseLine: sourceCloseLineOrigin,
		targetCloseLine: targetCloseLineOrigin,
	};

	const { sourceLine, targetLine, sourceCloseLine, targetCloseLine } =
		XML_LINES_STATUS_RULES[status];

	return {
		sourceLine: sourceLine?.(base) ?? base.baseSource,
		targetLine: targetLine?.(base) ?? base.baseTarget,
		sourceCloseLine: sourceCloseLine?.(base) ?? base.sourceCloseLine,
		targetCloseLine: targetCloseLine?.(base) ?? base.targetCloseLine,
	};
};

const createAttributeChangeItem = (
	node: DiffNode,
	path: string,
	attributeName: string,
	sourceValue: string | null,
	targetValue: string | null,
	context: XmlRenderingContext,
	lineNumber: number,
): ChangeItem => {
	return {
		id: context.changeIdCounter,
		status: SmartXmlNodeStatusEnum.CHANGED,
		path: `${path}.@${attributeName}`,
		sourceValue,
		targetValue,
		sourceLine: hasSourceNode(node) ? lineNumber : null,
		targetLine: hasTargetNode(node) ? lineNumber : null,
		sourceCloseLine: null,
		targetCloseLine: null,
		isClosing: false,
		isAttribute: true,
		attributeName,
	};
};

const processAttributesChanges = (
	node: DiffNode,
	path: string,
	context: XmlRenderingContext,
	isSourceSide: boolean,
): void => {
	if (
		node.status === SmartXmlNodeStatusEnum.ADDED ||
		node.status === SmartXmlNodeStatusEnum.DELETED
	) {
		return;
	}

	const nodeData = isSourceSide ? node.source : node.target;
	const oppositeNodeData = isSourceSide ? node.target : node.source;
	const currentLineNumber = isSourceSide
		? context.sourceLineCounter
		: context.targetLineCounter;

	if (!nodeData?.attributes) return;

	const currentAttrEntries = Object.entries(nodeData.attributes);

	currentAttrEntries.forEach(([attrName, attrValue]) => {
		const oppositeAttrValue = oppositeNodeData?.attributes?.[attrName];

		if (isSourceSide) {
			if (oppositeAttrValue === undefined || attrValue !== oppositeAttrValue) {
				context.changeIdCounter += 1;
				context.changes.push(
					createAttributeChangeItem(
						node,
						path,
						attrName,
						attrValue,
						oppositeAttrValue || null,
						context,
						currentLineNumber,
					),
				);
			}
		} else if (oppositeAttrValue === undefined) {
			context.changeIdCounter += 1;
			context.changes.push(
				createAttributeChangeItem(
					node,
					path,
					attrName,
					null,
					attrValue,
					context,
					currentLineNumber,
				),
			);
		}
	});
};

const createChangeItem = (
	node: DiffNode,
	path: string,
	context: XmlRenderingContext,
	isClosing: boolean = false,
): ChangeItem => {
	const { status, source: nodeSource, target: nodeTarget } = node;
	const { source: contextSource, target: contextTarget } = context.maps;
	const sourceLineFromMap = contextSource.lineMap[path];
	const targetLineFromMap = contextTarget.lineMap[path];
	const sourceCloseLineFromMap = contextSource.closingLineMap[path];
	const targetCloseLineFromMap = contextTarget.closingLineMap[path];

	const { sourceLine, targetLine, sourceCloseLine, targetCloseLine } =
		getLinesByStatus(
			status,
			sourceLineFromMap,
			targetLineFromMap,
			sourceCloseLineFromMap,
			targetCloseLineFromMap,
			isClosing,
		);

	return {
		id: context.changeIdCounter,
		status,
		path,
		sourceValue: nodeSource?.value || null,
		targetValue: nodeTarget?.value || null,
		sourceLine,
		targetLine,
		sourceCloseLine,
		targetCloseLine,
		isClosing,
	};
};

const processChanges = (changes: ChangeItem[]): ChangeItem[] => {
	const sortedChanges = changes.sort((a, b) => {
		const aLine = a.sourceLine || a.targetLine || 0;
		const bLine = b.sourceLine || b.targetLine || 0;
		return aLine - bLine;
	});

	const uniqueChanges = sortedChanges.map((change, index) => ({
		...change,
		id: index + 1,
	}));

	return uniqueChanges;
};

export {
	compareAttributes,
	shouldIncludeClosingTagInChanges,
	shouldIncludeNodeInChanges,
	getLinesByStatus,
	createAttributeChangeItem,
	processAttributesChanges,
	createChangeItem,
	processChanges,
};
