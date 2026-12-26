import { ref } from 'vue';
import { GenerationStatus } from '@devops/contracts-api';
import type {
	GetGenerationResponseDto,
	TestsComponentType,
	CommentsComponentType,
	GenerateContentType,
} from '@devops/contracts-api';
import { getGeneration } from '@/api/modules/branches/ai-generations';
import {
	sleep,
	extractBackendError,
	extractFilesFromZipContent,
} from '@/utils';
import { useToast } from '@/composables/useToast';
import { TOAST_NEGATIVE_DELAY } from '@/constants';
import type {
	AiGenerationData,
	UseAiGenerationReturn,
	AiGenerationSession,
	AiLastGeneration,
} from './types';
import { AI_GENERATORS, AI_GENERATION_POLLING_CONFIG } from './constants';

export const useAiGeneration = (): UseAiGenerationReturn => {
	const generationId = ref<number | null>(null);
	const isAiGenerationLoading = ref<boolean>(false);
	const isAiGenerationError = ref<boolean>(false);
	const isCanceled = ref<boolean>(false);
	const activeSession = ref<AiGenerationSession>(null);
	const aiGeneration = ref<AiGenerationData | null>(null);
	const lastGeneration = ref<AiLastGeneration>({
		type: null,
		sourceFileVersionId: null,
		componentType: null,
	});

	const toast = useToast();

	const setAiGenerationError = (error: unknown): void => {
		isAiGenerationError.value = true;
		toast.negative(extractBackendError(error), TOAST_NEGATIVE_DELAY);
	};

	const isSessionAlive = (session: symbol): boolean =>
		!isCanceled.value && activeSession.value === session;

	const handleGenerationSuccess = (
		response?: GetGenerationResponseDto,
	): void => {
		if (!response?.details) {
			isAiGenerationError.value = true;
			toast.negative('AI generation failed', TOAST_NEGATIVE_DELAY);
			return;
		}

		const { name, type, content } = response.details;

		aiGeneration.value = {
			result: response.details,
			component: {
				name,
				type,
				content,
				files: extractFilesFromZipContent(content),
			},
			response,
		};
	};

	const pollGenerationStatus = async (
		generationIdValue: number,
		session: symbol,
		timeoutMs = AI_GENERATION_POLLING_CONFIG.timeoutMs,
	): Promise<void> => {
		if (!isSessionAlive(session)) return;

		try {
			const response = await getGeneration({ generationId: generationIdValue });

			switch (response.status) {
				case GenerationStatus.Completed: {
					handleGenerationSuccess(response);
					return;
				}

				case GenerationStatus.Exception: {
					isAiGenerationError.value = true;
					toast.negative('AI generation failed', TOAST_NEGATIVE_DELAY);
					return;
				}

				case GenerationStatus.InProgress:
				default: {
					await sleep(timeoutMs);
					return await pollGenerationStatus(
						generationIdValue,
						session,
						timeoutMs,
					);
				}
			}
		} catch (error) {
			setAiGenerationError(error);
		}
	};

	const startAiGeneration = async (
		generationType: GenerateContentType,
		fileVersionId: number,
		componentType: TestsComponentType | CommentsComponentType,
	): Promise<void> => {
		const session = Symbol('ai-generation');

		activeSession.value = session;
		isCanceled.value = false;
		isAiGenerationError.value = false;
		aiGeneration.value = null;

		lastGeneration.value = {
			type: generationType,
			sourceFileVersionId: fileVersionId,
			componentType,
		};

		try {
			isAiGenerationLoading.value = true;

			const generator = AI_GENERATORS[generationType];
			if (!generator) {
				setAiGenerationError('Unknown generator type');
				return;
			}

			const { id } = await generator(fileVersionId, componentType);
			if (!isSessionAlive(session)) return;

			generationId.value = id;
			await pollGenerationStatus(id, session);
		} catch (error) {
			setAiGenerationError(error);
		} finally {
			isAiGenerationLoading.value = false;
		}
	};

	const retryAiGeneration = async (): Promise<void> => {
		isAiGenerationError.value = false;
		isAiGenerationLoading.value = true;

		try {
			generationId.value = null;
			activeSession.value = null;

			const { type, sourceFileVersionId, componentType } = lastGeneration.value;
			if (type && sourceFileVersionId != null && componentType) {
				await startAiGeneration(type, sourceFileVersionId, componentType);
				return;
			}

			setAiGenerationError('Cannot retry generation');
		} finally {
			isAiGenerationLoading.value = false;
		}
	};

	const cancelAiGeneration = (): void => {
		isCanceled.value = true;
		activeSession.value = null;
		isAiGenerationLoading.value = false;
		aiGeneration.value = null;
		generationId.value = null;
		isAiGenerationError.value = false;
	};

	return {
		isAiGenerationLoading,
		isAiGenerationError,
		aiGeneration,
		startAiGeneration,
		retryAiGeneration,
		cancelAiGeneration,
	};
};
