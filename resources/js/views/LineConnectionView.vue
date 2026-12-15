<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
    disconnectLineApi,
    generateLineConnectionCodeApi,
    getLineConnectionStatusApi,
} from '../api/lineConnection';
import ConnectionCode from '../components/line/ConnectionCode.vue';
import ConnectionStatus from '../components/line/ConnectionStatus.vue';
import { useAuthStore } from '../stores/auth';
import { useUiStore } from '../stores/ui';

const route = useRoute();
const authStore = useAuthStore();
const uiStore = useUiStore();

const loading = ref(true);
const loadError = ref('');
const generating = ref(false);
const disconnecting = ref(false);

const status = ref({
    is_connected: false,
    connected_at: null,
    connection_code: null,
    code_expires_at: null,
});

const isWelcome = computed(() => route.query.welcome === '1');

const generatedCode = ref(
    route.query.welcome === '1' && authStore.onboardingConnectionCode
        ? authStore.onboardingConnectionCode
        : ''
);
const generatedExpiresAt = ref('');
const justConnected = ref(false);
const isPolling = ref(false);

let pollIntervalId = null;
let visibilityListenerAttached = false;
let pollInFlight = false;

const LINE_ERROR_MAP = {
    'LINE account already connected': 'บัญชีนี้เชื่อมต่อกับ LINE อยู่แล้ว',
    'No LINE account connected': 'ไม่พบบัญชี LINE ที่เชื่อมต่ออยู่',
    'Failed to disconnect LINE account':
        'ไม่สามารถยกเลิกการเชื่อมต่อ LINE ได้ กรุณาลองใหม่อีกครั้ง',
};

const resolveThaiError = (error, fallbackMessage) => {
    const rawError = error.response?.data?.error || error.response?.data?.message;
    if (rawError && LINE_ERROR_MAP[rawError]) {
        return LINE_ERROR_MAP[rawError];
    }
    if (rawError && /[\u0E00-\u0E7F]/.test(rawError)) {
        return rawError;
    }
    return error.userMessage || fallbackMessage;
};

const stopPolling = () => {
    if (pollIntervalId !== null) {
        window.clearInterval(pollIntervalId);
        pollIntervalId = null;
    }

    if (visibilityListenerAttached) {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        visibilityListenerAttached = false;
    }

    isPolling.value = false;
};

const pollStatus = async () => {
    if (pollInFlight || !generatedCode.value || status.value.is_connected) {
        return;
    }

    pollInFlight = true;
    try {
        const { data } = await getLineConnectionStatusApi();
        if (data.is_connected) {
            stopPolling();
            status.value = data;
            generatedCode.value = '';
            generatedExpiresAt.value = '';
            authStore.clearOnboardingConnectionCode();
            if (authStore.user) {
                authStore.user.has_line_connection = true;
            }
            justConnected.value = true;
            uiStore.toastSuccess('เชื่อมต่อบัญชี LINE สำเร็จแล้ว!');
        }
    } catch {
        // Silent background poll; transient errors will retry on next tick or visibility change
    } finally {
        pollInFlight = false;
    }
};

function handleVisibilityChange() {
    if (!document.hidden) {
        pollStatus();
    }
}

const startPolling = () => {
    if (!generatedCode.value || status.value.is_connected) {
        stopPolling();
        return;
    }

    if (pollIntervalId === null) {
        pollIntervalId = window.setInterval(() => {
            if (!document.hidden) {
                pollStatus();
            }
        }, 4000);
    }

    if (!visibilityListenerAttached) {
        document.addEventListener('visibilitychange', handleVisibilityChange);
        visibilityListenerAttached = true;
    }

    isPolling.value = true;
};

watch(
    [generatedCode, () => status.value.is_connected],
    ([code, connected]) => {
        if (code && !connected) {
            startPolling();
        } else {
            stopPolling();
        }
    }
);

const fetchStatus = async () => {
    loading.value = true;
    loadError.value = '';

    try {
        const { data } = await getLineConnectionStatusApi();
        status.value = data;

        if (data.is_connected) {
            generatedCode.value = '';
            generatedExpiresAt.value = '';
            authStore.clearOnboardingConnectionCode();
        } else if (data.connection_code) {
            generatedCode.value = data.connection_code;
            generatedExpiresAt.value = data.code_expires_at || '';
        } else if (isWelcome.value && authStore.onboardingConnectionCode) {
            generatedCode.value = authStore.onboardingConnectionCode;
            generatedExpiresAt.value = '';
        } else {
            generatedCode.value = '';
            generatedExpiresAt.value = '';
        }
    } catch (error) {
        loadError.value = resolveThaiError(
            error,
            'ไม่สามารถโหลดสถานะการเชื่อมต่อ LINE ได้ กรุณาลองใหม่อีกครั้ง'
        );
    } finally {
        loading.value = false;
    }
};

const generateCode = async () => {
    generating.value = true;
    justConnected.value = false;

    try {
        const { data } = await generateLineConnectionCodeApi();
        status.value.connection_code = data.connection_code;
        status.value.code_expires_at = data.expires_at;
        generatedCode.value = data.connection_code;
        generatedExpiresAt.value = data.expires_at || '';

        if (isWelcome.value) {
            authStore.setOnboardingConnectionCode(data.connection_code);
        }

        startPolling();
        uiStore.toastSuccess('สร้างรหัสเชื่อมต่อใหม่แล้ว');
    } catch (error) {
        uiStore.toastError(
            resolveThaiError(error, 'ไม่สามารถสร้างรหัสเชื่อมต่อได้ กรุณาลองใหม่อีกครั้ง')
        );
    } finally {
        generating.value = false;
    }
};

const disconnect = async () => {
    disconnecting.value = true;
    stopPolling();
    justConnected.value = false;

    try {
        await disconnectLineApi();
        authStore.clearOnboardingConnectionCode();
        if (authStore.user) {
            authStore.user.has_line_connection = false;
        }
        await fetchStatus();
        uiStore.toastSuccess('ยกเลิกการเชื่อมต่อ LINE สำเร็จ');
    } catch (error) {
        uiStore.toastError(
            resolveThaiError(error, 'ไม่สามารถยกเลิกการเชื่อมต่อได้ กรุณาลองใหม่อีกครั้ง')
        );
    } finally {
        disconnecting.value = false;
    }
};

onMounted(fetchStatus);
onUnmounted(stopPolling);
</script>

<template>
    <section class="space-y-4">
        <div
            v-if="loading"
            role="status"
            aria-live="polite"
            class="jt-card p-6 text-center"
        >
            <div
                aria-hidden="true"
                class="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700"
            />
            <p class="text-sm font-medium text-slate-700">
                กำลังตรวจสอบสถานะการเชื่อมต่อ LINE...
            </p>
        </div>

        <div
            v-else-if="loadError"
            class="jt-card space-y-3 p-5 text-center"
        >
            <p class="font-semibold text-red-700">โหลดข้อมูลไม่สำเร็จ</p>
            <p class="text-sm text-slate-600">{{ loadError }}</p>
            <button
                type="button"
                class="jt-button jt-button-primary"
                @click="fetchStatus"
            >
                ลองใหม่อีกครั้ง
            </button>
        </div>

        <template v-else>
            <div
                v-if="isWelcome && !status.is_connected"
                class="jt-card border-emerald-300 bg-emerald-50/80 p-4"
            >
                <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 class="text-lg font-semibold text-emerald-900">
                            ยินดีต้อนรับสู่จดตังค์!
                        </h1>
                        <p class="mt-0.5 text-sm text-emerald-800">
                            คัดลอกรหัสด้านล่างแล้วส่งในแชท LINE ของบอทจดตังค์ เพื่อเริ่มบันทึกรายรับรายจ่ายผ่านแชทได้ทันที
                        </p>
                    </div>
                    <router-link
                        to="/dashboard"
                        class="jt-button jt-button-outline inline-flex shrink-0 items-center justify-center text-sm"
                    >
                        ไปหน้าภาพรวม (เชื่อมต่อภายหลัง)
                    </router-link>
                </div>
            </div>

            <div
                v-if="justConnected && status.is_connected"
                role="status"
                aria-live="polite"
                class="jt-card border-emerald-300 bg-emerald-50 p-4 text-emerald-900"
            >
                <p class="font-semibold">
                    เชื่อมต่อบัญชี LINE สำเร็จแล้ว! 🎉 คุณสามารถพิมพ์รายรับ-รายจ่ายในแชท LINE ได้ทันที
                </p>
            </div>

            <ConnectionStatus
                :status="status"
                :loading="disconnecting"
                @disconnect="disconnect"
            />

            <ConnectionCode
                v-if="!status.is_connected"
                :code="generatedCode"
                :expires-at="generatedExpiresAt"
                :loading="generating"
                :polling="isPolling"
                @generate="generateCode"
                @expired="stopPolling"
            />
        </template>
    </section>
</template>
