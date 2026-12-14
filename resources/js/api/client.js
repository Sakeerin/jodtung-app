import axios from 'axios';
import router, { sanitizeRedirectPath } from '../router';
import { useAuthStore } from '../stores/auth';
import { useUiStore } from '../stores/ui';

const apiClient = axios.create({
    baseURL: '/api',
    timeout: 15000,
    headers: {
        Accept: 'application/json',
    },
});

const AUTH_EXCLUDED_401_PATHS = [
    '/auth/login',
    '/auth/register',
    '/auth/line-auto-login',
    '/auth/logout',
];

let isHandlingUnauthorized = false;

apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('jodtung_token');

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.code === 'ECONNABORTED' || error.message?.toLowerCase().includes('timeout')) {
            error.userMessage = 'การเชื่อมต่อใช้เวลานานเกินไป กรุณาลองใหม่';
        } else if (!error.response) {
            error.userMessage = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ต';
        } else if (error.response.status === 429) {
            error.userMessage = 'ทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่';
        }

        const status = error.response?.status;
        const requestUrl = error.config?.url || '';
        const isExcludedAuthEndpoint = AUTH_EXCLUDED_401_PATHS.some((endpoint) =>
            requestUrl.includes(endpoint)
        );
        const currentPathname = typeof window !== 'undefined' ? window.location.pathname : '';

        if (status === 401 && !isExcludedAuthEndpoint) {
            if (currentPathname.startsWith('/auto-login')) {
                useAuthStore().clearSession();
                return Promise.reject(error);
            }

            if (!isHandlingUnauthorized) {
                isHandlingUnauthorized = true;

                const authStore = useAuthStore();
                const uiStore = useUiStore();
                const currentRoute = router.currentRoute.value;
                const currentPath =
                    currentRoute?.fullPath ||
                    (typeof window !== 'undefined'
                        ? `${window.location.pathname}${window.location.search}`
                        : '/dashboard');
                const routePath = currentRoute?.path || currentPathname;
                const isPublicAuthPage = ['/login', '/register', '/auto-login'].includes(routePath);
                const isProtectedPage =
                    Boolean(currentRoute?.meta?.requiresAuth) || !isPublicAuthPage;
                const safeRedirect = isProtectedPage
                    ? sanitizeRedirectPath(currentPath, null)
                    : null;

                authStore.clearSession();
                uiStore.toastError('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');

                Promise.resolve(
                    router.replace(
                        safeRedirect
                            ? { path: '/login', query: { redirect: safeRedirect } }
                            : { path: '/login' }
                    )
                ).finally(() => {
                    if (typeof window !== 'undefined') {
                        window.setTimeout(() => {
                            isHandlingUnauthorized = false;
                        }, 300);
                    } else {
                        isHandlingUnauthorized = false;
                    }
                });
            }
        }

        return Promise.reject(error);
    }
);

export default apiClient;
