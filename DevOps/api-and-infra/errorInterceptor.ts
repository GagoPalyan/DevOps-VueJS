import { GetTenantDatabaseResponseDtoStatusEnum } from '@devops/contracts-api';
import { getAppURIs } from '@/utils';
import type { AxiosError, AxiosResponse } from 'axios';
import AuthService from '../auth/auth.service';
import { ERROR_DATABASE_CREATING } from './constants';

const SERVER_URI = getAppURIs().server;

const errorInterceptor = {
	async onRejected(error: AxiosError): Promise<void> {
		if (error?.config?.baseURL && error.config.baseURL.startsWith(SERVER_URI)) {
			const { response } = error;

			if (!response) {
				return Promise.reject(
					new Error(
						"We couldn't reach the server. Please check your connection and try again.",
					),
				);
			}

			const { status, data }: AxiosResponse = response;

			if (status === 408 || error.code === 'ECONNABORTED') {
				return Promise.reject(
					new Error(
						'The request timed out. Please check your connection and try again.',
					),
				);
			}

			if (
				status === 200 &&
				error.code === GetTenantDatabaseResponseDtoStatusEnum.Exception
			) {
				return Promise.reject(new Error(ERROR_DATABASE_CREATING));
			}

			if (!data) {
				return Promise.reject(
					new Error('Something went wrong. Please try again.'),
				);
			}

			if (status === 401) {
				window.location.replace(AuthService.getLoginUrl());
				return Promise.resolve();
			}

			return Promise.reject(
				new Error(data.message || 'Something went wrong. Please try again.'),
			);
		}

		return Promise.reject(new Error('Something went wrong. Please try again.'));
	},
};

export default errorInterceptor;
