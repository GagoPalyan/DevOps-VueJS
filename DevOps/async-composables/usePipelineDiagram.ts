import { ref, watch } from 'vue';
import { MarkerType, useVueFlow } from '@vue-flow/core';
import {
	type ActivityStepStatus,
	type GetPipelineActivityStep,
	type ListStepsResponseData,
} from '@devops/contracts-api';
import { WorkflowType } from '@devops/contracts-api';
import {
	INITIAL_EDGES,
	INITIAL_NODES,
} from '@/components/others/PipelineDiagram/constants';
import type { UsePipelineDiagramReturn } from '@/composables/pipelineDiagram/types';
import {
	type OperationNodeData,
	OperationNodeHandle,
} from '@/components/others/PipelineDiagram/components/OperationNode/types';
import { layout } from '@/components/others/PipelineDiagram/utils';
import type {
	CustomEdge,
	CustomNode,
} from '@/components/others/PipelineDiagram/types';
import type { OperationActivityNodeData } from '@/components/others/PipelineDiagram/components/OperationActivityNode/types';

export const usePipelineDiagram = (
	isActivity: boolean,
): UsePipelineDiagramReturn => {
	const { setEdges, updateNodeData, setNodes, updateEdgeData } = useVueFlow();

	const edgeIdIncrementor = ref<number>(0);
	const createdNodes = new Set<number>();

	const nodes = ref<CustomNode[]>([...INITIAL_NODES]);
	const edges = ref<CustomEdge[]>([...INITIAL_EDGES]);
	const selectedNode = ref<string>('');
	const selectedEdge = ref<string>('');

	let newNodes: CustomNode[] = [...INITIAL_NODES];
	let newEdges: CustomEdge[] = [...INITIAL_EDGES];

	const reset = (): void => {
		newEdges = [];
		newNodes = [...INITIAL_NODES];
		createdNodes.clear();
	};

	const addOperationNode = (step: ListStepsResponseData): void => {
		const { id, name, failedNext, successNext, workflow, manifest } = step;

		const newNode: CustomNode = {
			id: id.toString(),
			type: 'operation',
			position: { x: 0, y: 0 },
			data: {
				id: id.toString(),
				name,
				workflow,
				failedNextId: failedNext?.id || 'stop',
				successNextId: successNext?.id || 'stop',
				selected: false,
			} as OperationNodeData,
		};

		if (
			workflow === WorkflowType.Deploy ||
			workflow === WorkflowType.Validate
		) {
			(newNode.data as OperationNodeData).organizationInputs = { ...manifest };
		}

		if (workflow === WorkflowType.Rollback) {
			(newNode.data as OperationNodeData).rollbackInputs = { ...manifest };
		}

		if (workflow === WorkflowType.WebHook) {
			(newNode.data as OperationNodeData).webhookInputs = { ...manifest };
		}

		if (workflow === WorkflowType.ManualStep) {
			(newNode.data as OperationNodeData).manualStepInputs = { ...manifest };
		}

		newNodes = [...newNodes, newNode];
	};

	const addOperationActivityNode = (step: GetPipelineActivityStep): void => {
		const {
			id,
			name,
			jobId,
			status,
			duration,
			createdAt,
			completedAt,
			workflow,
		} = step;

		const newNode: CustomNode = {
			id: id.toString(),
			type: 'operation-activity',
			position: { x: 0, y: 0 },
			data: {
				id: id.toString(),
				name: name!,
				jobId: jobId?.toString(),
				workflow,
				status,
				duration,
				createdAt,
				completedAt,
				selected: false,
			} as OperationActivityNodeData,
		};

		newNodes = [...newNodes, newNode];
	};

	const addNode = (
		step: ListStepsResponseData | GetPipelineActivityStep,
	): void => {
		if (createdNodes.has(step.id)) {
			return;
		}

		createdNodes.add(step.id);

		if (isActivity) {
			addOperationActivityNode(step as GetPipelineActivityStep);
		} else {
			addOperationNode(step as ListStepsResponseData);
		}
	};

	const addOperationEdge = (
		sourceId: string,
		targetId: string,
		sourceHandle: OperationNodeHandle,
		sourceActivityStep?: ActivityStepStatus,
	): void => {
		// TODO: try to move markerColor logic to CustomEdge
		const markerColors: Record<string, string> = {
			[OperationNodeHandle.SUCCESS]: '#4a8946',
			[OperationNodeHandle.FAILED]: '#992e52',
		};

		const markerColor = markerColors[sourceHandle ?? ''];

		newEdges.push({
			id: edgeIdIncrementor.value.toString(),
			source: sourceId,
			target: targetId,
			sourceHandle,
			markerEnd: {
				type: MarkerType.ArrowClosed,
				color: markerColor,
			},
			data: {
				isActivity,
				isSelected: false,
				sourceStepHandle: sourceHandle,
				sourceActivityStepStatus: sourceActivityStep,
			},
		});

		edgeIdIncrementor.value += 1;
	};

	const initNodesAndEdgesRecursively = (
		step: Readonly<ListStepsResponseData | GetPipelineActivityStep>,
	): void => {
		const stepId = step.id.toString();
		const stepStatus = (step as GetPipelineActivityStep).status;
		addNode(step);

		if (!step.successNext && !step.failedNext) {
			addOperationEdge(stepId, 'stop', OperationNodeHandle.STOP, stepStatus);
			return;
		}

		if (step.successNext && step.workflow === WorkflowType.ManualStep) {
			initNodesAndEdgesRecursively(step.successNext);
			addOperationEdge(
				stepId,
				step.successNext.id.toString(),
				OperationNodeHandle.SUCCESS_FAILED,
				stepStatus,
			);
			return;
		}

		if (step.successNext && step.successNext.id === step.failedNext?.id) {
			initNodesAndEdgesRecursively(step.successNext);
			initNodesAndEdgesRecursively(step.failedNext);
			addOperationEdge(
				stepId,
				step.successNext.id.toString(),
				OperationNodeHandle.SUCCESS_FAILED,
				stepStatus,
			);
			return;
		}

		if (step.successNext) {
			initNodesAndEdgesRecursively(step.successNext);
			addOperationEdge(
				stepId,
				step.successNext.id.toString(),
				OperationNodeHandle.SUCCESS,
				stepStatus,
			);
		} else {
			addOperationEdge(stepId, 'stop', OperationNodeHandle.SUCCESS, stepStatus);
		}

		if (step.failedNext) {
			initNodesAndEdgesRecursively(step.failedNext);
			addOperationEdge(
				stepId,
				step.failedNext.id.toString(),
				OperationNodeHandle.FAILED,
				stepStatus,
			);
		} else {
			addOperationEdge(stepId, 'stop', OperationNodeHandle.FAILED, stepStatus);
		}
	};

	const initDiagram = async (
		headStep:
			| Readonly<ListStepsResponseData>
			| Readonly<GetPipelineActivityStep>
			| undefined,
	): Promise<void> => {
		if (!headStep) {
			edges.value = [...INITIAL_EDGES];
			nodes.value = [...INITIAL_NODES];

			return;
		}

		reset();
		initNodesAndEdgesRecursively(headStep);
		addOperationEdge(
			'start',
			headStep.id.toString(),
			OperationNodeHandle.START,
		);
		const positionedNodes = await layout(newNodes, newEdges);
		setNodes(positionedNodes);
		setEdges(newEdges);
	};

	watch(selectedNode, (value, oldValue) => {
		updateNodeData(value, {
			selected: true,
		});

		if (oldValue) {
			updateNodeData(oldValue, {
				selected: false,
			});
		}

		if (isActivity) {
			return;
		}

		const updatedEdges: CustomEdge[] = (edges.value as CustomEdge[]).map(
			(edge: CustomEdge): CustomEdge =>
				edge.source === value || edge.target === value
					? { ...edge, animated: true }
					: { ...edge, animated: false },
		);

		setEdges(updatedEdges);
	});

	watch(selectedEdge, (value, oldValue) => {
		updateEdgeData(value, {
			isSelected: true,
		});

		if (oldValue) {
			updateEdgeData(oldValue, {
				isSelected: false,
			});
		}
	});

	return {
		nodes,
		edges,
		selectedNode,
		selectedEdge,
		initDiagram,
	} as UsePipelineDiagramReturn;
};
