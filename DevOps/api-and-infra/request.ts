import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { getAppURIs, getPostHogSessionId } from '@/utils';
import responseInterceptor from './core/interceptors/responseInterceptor';
import errorInterceptor from './core/interceptors/errorInterceptor';

const SERVER_URI = getAppURIs().server;

const createAxiosInstance = (): AxiosInstance => {
  const config: AxiosRequestConfig = {
    baseURL: `${SERVER_URI}/api`,
    withCredentials: true,
  };

  const instance = axios.create(config);

  instance.interceptors.request.use((requestConfig: InternalAxiosRequestConfig) => {
    const sessionId = getPostHogSessionId();
    if (sessionId) {
      requestConfig.headers.set('X-Analytics-Session-Id', sessionId);
    }
    return requestConfig;
  });

  instance.interceptors.response.use(responseInterceptor.onFulfilled, errorInterceptor.onRejected);

  return instance;
};

const request = createAxiosInstance();

export default request;
