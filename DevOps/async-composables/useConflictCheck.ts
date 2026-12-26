import { ref } from 'vue';
import { GetConflictStatusResponseDtoStatusEnum as ConflictStatus } from '@devops/contracts-api';
import { getPullRequestConflictStatus } from '@/api/modules/pull-requests/conflicts';
import { getConflicts } from '@/api/modules/pull-requests/conflicts-components';
import {
	CONFLICTS_CHECKING_INTERVAL_MS,
	TOAST_NEGATIVE_DELAY,
} from '@/constants';
import { useToast } from '@/composables/useToast';
import type {
	CheckConflictsOptions,
	ConflictCheckState,
	UseConflictCheckReturn,
} from './types';

const AFTER_RESOLVE_MAX_ATTEMPTS = 24;

export function useConflictCheck(): UseConflictCheckReturn {
	const toast = useToast();

	const conflict = ref<ConflictCheckState>();
	const isLoading = ref(false);
	let pollTimer: ReturnType<typeof setTimeout> | undefined;
	let afterResolveAttempts = 0;

	const clearPollTimer = (): void => {
		if (pollTimer) {
			clearTimeout(pollTimer);
			pollTimer = undefined;
		}
	};

	const stopPolling = (): void => {
		clearPollTimer();
		afterResolveAttempts = 0;
	};

	const isCheckingStatus = (status: ConflictStatus): boolean =>
		status === ConflictStatus.InProgress ||
		status === ConflictStatus.NotStarted;

	const isFailedStatus = (status: ConflictStatus): boolean =>
		status === ConflictStatus.Exception || status === ConflictStatus.Aborted;

	const checkConflicts = async (
		sourceBranchId: number,
		targetBranchId: number,
		options?: CheckConflictsOptions,
		isContinuation = false,
	): Promise<void> => {
		if (isContinuation) {
			clearPollTimer();
		} else {
			stopPolling();
		}

		if (options?.afterResolve) {
			afterResolveAttempts += 1;
		}

		isLoading.value = true;
		conflict.value = {
			...conflict.value,
			isConflictChecking: true,
		};

		try {
			const result = await getPullRequestConflictStatus({
				sourceBranchId,
				targetBranchId,
			});

			const isApiChecking = isCheckingStatus(result.status);
			const isCheckFailed = isFailedStatus(result.status);

			let countConflicts: number | undefined;

			if (result.id && result.status === ConflictStatus.Completed) {
				const conflictResult = await getConflicts({
					branchConflictsId: result.id,
					offset: 0,
					limit: 10,
				});

				countConflicts = conflictResult.count;
			}

			const hasStaleConflictsAfterResolve =
				Boolean(options?.afterResolve) &&
				!isApiChecking &&
				!isCheckFailed &&
				(countConflicts ?? 0) > 0;

			if (
				hasStaleConflictsAfterResolve &&
				afterResolveAttempts >= AFTER_RESOLVE_MAX_ATTEMPTS
			) {
				conflict.value = {
					branchConflictsId: result.id,
					isConflictChecking: false,
					countConflicts,
					status: result.status,
				};
			} else {
				conflict.value = {
					branchConflictsId: result.id,
					isConflictChecking: isApiChecking || hasStaleConflictsAfterResolve,
					countConflicts,
					status: result.status,
				};
			}
		} catch (error) {
			toast.negative(error as string, TOAST_NEGATIVE_DELAY);
		} finally {
			isLoading.value = false;
		}

		const state = conflict.value;
		const shouldPoll =
			Boolean(state?.isConflictChecking) ||
			(Boolean(options?.afterResolve) &&
				(state?.countConflicts ?? 0) > 0 &&
				afterResolveAttempts < AFTER_RESOLVE_MAX_ATTEMPTS);

		if (shouldPoll) {
			pollTimer = setTimeout(
				() => checkConflicts(sourceBranchId, targetBranchId, options, true),
				CONFLICTS_CHECKING_INTERVAL_MS,
			);
		} else {
			afterResolveAttempts = 0;
		}
	};

	return {
		conflict,
		isLoading,
		checkConflicts,
		stopPolling,
	};
}
