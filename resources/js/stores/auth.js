import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import {
    getCurrentUserApi,
    liffLoginApi,
    lineAutoLoginApi,
    loginApi,
    logoutApi,
    registerApi,
} from '../api/auth';
import { useCategoryStore } from './category';
import { useDashboardStore } from './dashboard';
import { useGroupStore } from './group';
import { useShortcutStore } from './shortcut';
import { useTransactionStore } from './transaction';

const TOKEN_STORAGE_KEY = 'jodtung_token';
const WELCOME_CODE_STORAGE_KEY = 'jodtung_welcome_line_code';

export const useAuthStore = defineStore('auth', () => {
    const token = ref(localStorage.getItem(TOKEN_STORAGE_KEY));
    const user = ref(null);
    const loading = ref(false);
    const userFetchAttempted = ref(false);
    const onboardingConnectionCode = ref(
        sessionStorage.getItem(WELCOME_CODE_STORAGE_KEY) || ''
    );

    const isAuthenticated = computed(() => Boolean(token.value));

    const persistToken = (nextToken) => {
        token.value = nextToken;
        localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    };

    const setOnboardingConnectionCode = (code) => {
        const normalized = code ? String(code) : '';
        onboardingConnectionCode.value = normalized;

        if (normalized) {
            sessionStorage.setItem(WELCOME_CODE_STORAGE_KEY, normalized);
        } else {
            sessionStorage.removeItem(WELCOME_CODE_STORAGE_KEY);
        }
    };

    const clearOnboardingConnectionCode = () => {
        onboardingConnectionCode.value = '';
        sessionStorage.removeItem(WELCOME_CODE_STORAGE_KEY);
    };

    const resetDomainStores = () => {
        useDashboardStore().resetState();
        useTransactionStore().resetState();
        useShortcutStore().resetState();
        useCategoryStore().resetState();
        useGroupStore().resetState();
    };

    const clearSession = () => {
        token.value = null;
        user.value = null;
        userFetchAttempted.value = false;
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        clearOnboardingConnectionCode();
        resetDomainStores();
    };

    const fetchCurrentUser = async () => {
        if (!token.value) {
            return null;
        }

        userFetchAttempted.value = true;
        const { data } = await getCurrentUserApi();
        user.value = data.data.user;

        return user.value;
    };

    const login = async (credentials) => {
        loading.value = true;

        try {
            const { data } = await loginApi(credentials);
            resetDomainStores();
            clearOnboardingConnectionCode();
            persistToken(data.data.token);
            user.value = data.data.user;
            userFetchAttempted.value = true;
            return data;
        } finally {
            loading.value = false;
        }
    };

    const register = async (payload) => {
        loading.value = true;

        try {
            const { data } = await registerApi(payload);
            resetDomainStores();
            persistToken(data.data.token);
            user.value = data.data.user;
            userFetchAttempted.value = true;
            setOnboardingConnectionCode(data?.data?.connection_code || '');
            return data;
        } finally {
            loading.value = false;
        }
    };

    const autoLoginFromLine = async (lineToken) => {
        loading.value = true;

        try {
            const { data } = await lineAutoLoginApi(lineToken);
            resetDomainStores();
            clearOnboardingConnectionCode();
            persistToken(data.data.token);
            user.value = data.data.user;
            userFetchAttempted.value = true;
            return data;
        } finally {
            loading.value = false;
        }
    };

    const loginWithLiff = async (idToken) => {
        loading.value = true;

        try {
            const { data } = await liffLoginApi(idToken);
            resetDomainStores();
            clearOnboardingConnectionCode();
            persistToken(data.data.token);
            user.value = data.data.user;
            userFetchAttempted.value = true;
            return data;
        } finally {
            loading.value = false;
        }
    };

    const logout = async () => {
        loading.value = true;

        try {
            if (token.value) {
                await logoutApi();
            }
        } catch {
            // Always clear local session even if token is already expired or offline
        } finally {
            loading.value = false;
            clearSession();
        }
    };

    return {
        token,
        user,
        loading,
        userFetchAttempted,
        onboardingConnectionCode,
        isAuthenticated,
        setOnboardingConnectionCode,
        clearOnboardingConnectionCode,
        clearSession,
        fetchCurrentUser,
        login,
        register,
        autoLoginFromLine,
        loginWithLiff,
        logout,
    };
});
