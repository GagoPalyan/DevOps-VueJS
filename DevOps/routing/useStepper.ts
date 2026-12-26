import { computed, onMounted, type Ref, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { StepsProps } from '@devops/design-system-v2';
import type { StepItem, UseStepperReturn } from '@/composables/stepper/types';
import type { AppRouteNames } from '@/router/types';

export const useStepper = (steps: Ref<StepItem[]>): UseStepperReturn => {
	const route = useRoute();
	const router = useRouter();

	const activeStep = ref<AppRouteNames>(steps.value[0].value);

	const stepper = computed<StepsProps<AppRouteNames>>(() => ({
		steps: steps.value,
		activeStep: activeStep.value,
	}));

	const setActiveStep = (value: AppRouteNames): void => {
		activeStep.value = value;
	};

	const findStepIndex = (): number =>
		steps.value.findIndex((step: StepItem) => step.value === activeStep.value);

	const nextStep = (): void => {
		const currentIndex = findStepIndex();
		const next = steps.value[currentIndex + 1];

		if (next) {
			setActiveStep(next.value);
		}
	};

	const backStep = (): void => {
		const currentIndex = findStepIndex();
		const back = steps.value[currentIndex - 1];

		if (back) {
			setActiveStep(back.value);
		}
	};

	watch(activeStep, async (newValue: AppRouteNames): Promise<void> => {
		await router.push({
			name: newValue,
			query: { from: String(route.name) },
		});
	});

	onMounted(() => {
		const current = steps.value.find(
			(step: StepItem) => step.value === route.name,
		);

		if (current) {
			setActiveStep(current.value);
		}
	});

	return {
		activeStep,
		stepper,
		nextStep,
		backStep,
		setActiveStep,
	};
};
