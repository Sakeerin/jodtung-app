<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { useUiStore } from '../stores/ui';

const authStore = useAuthStore();
const uiStore = useUiStore();
const route = useRoute();
const router = useRouter();

const state = ref('loading');
const pendingToken = ref('');
const errorTitle = ref('เข้าสู่ระบบไม่สำเร็จ');
const errorMessage = ref('ลิงก์อาจหมดอายุแล้ว กรุณาลองเปิดจาก LINE อีกครั้ง');

const attemptAutoLogin = async () => {
    if (!pendingToken.value) {
        state.value = 'invalid';
        errorTitle.value = 'ไม่พบลิงก์ยืนยันตัวตน';
        errorMessage.value = 'ไม่พบข้อมูลสำหรับเข้าสู่ระบบอัตโนมัติ กรุณาเปิดลิงก์จากแชท LINE อีกครั้ง';
        uiStore.toastError('ไม่พบ token สำหรับเข้าสู่ระบบจาก LINE');
        return;
    }

    state.value = 'loading';

    try {
        await authStore.autoLoginFromLine(pendingToken.value);
        pendingToken.value = '';
        uiStore.toastSuccess('เข้าสู่ระบบจาก LINE สำเร็จ');
        router.replace('/dashboard');
    } catch (error) {
        const status = error.response?.status;
        const isTransientError = !error.response || status >= 500 || status === 429;

        if (isTransientError) {
            state.value = 'retryable';
            errorTitle.value = 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ';
            errorMessage.value =
                error.userMessage ||
                error.response?.data?.message ||
                'ไม่สามารถยืนยันตัวตนได้ชั่วคราว กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง';
            uiStore.toastError(errorMessage.value);
            return;
        }

        pendingToken.value = '';
        state.value = 'invalid';
        errorTitle.value = 'เข้าสู่ระบบไม่สำเร็จ';
        errorMessage.value =
            error.response?.data?.message ||
            'ลิงก์เข้าสู่ระบบหมดอายุหรือถูกใช้งานไปแล้ว กรุณาขอลิงก์ใหม่จากแชท LINE';
        uiStore.toastError(errorMessage.value);
    }
};

onMounted(() => {
    const rawToken = Array.isArray(route.query.token)
        ? route.query.token[0]
        : route.query.token;
    pendingToken.value = typeof rawToken === 'string' ? rawToken.trim() : '';

    if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', '/auto-login');
    }

    attemptAutoLogin();
});
</script>

<template>
    <div class="mx-auto max-w-md pt-10">
        <section class="jt-card p-6 text-center">
            <div
                v-if="state === 'loading'"
                role="status"
                aria-live="polite"
                class="space-y-3"
            >
                <div
                    aria-hidden="true"
                    class="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700"
                />
                <h1 class="text-xl font-semibold">กำลังเข้าสู่ระบบจาก LINE</h1>
                <p class="text-sm text-slate-600">โปรดรอสักครู่ ระบบกำลังยืนยันตัวตนของคุณ</p>
            </div>

            <div v-else-if="state === 'retryable'" class="space-y-3">
                <h1 class="text-xl font-semibold text-amber-800">{{ errorTitle }}</h1>
                <p class="text-sm text-slate-600">{{ errorMessage }}</p>
                <div class="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
                    <button
                        type="button"
                        class="jt-button jt-button-primary inline-flex items-center justify-center"
                        :disabled="authStore.loading"
                        @click="attemptAutoLogin"
                    >
                        {{ authStore.loading ? 'กำลังลองใหม่...' : 'ลองใหม่อีกครั้ง' }}
                    </button>
                    <router-link
                        to="/login"
                        class="jt-button jt-button-outline inline-flex items-center justify-center"
                    >
                        ไปหน้าเข้าสู่ระบบ
                    </router-link>
                </div>
            </div>

            <div v-else class="space-y-3">
                <h1 class="text-xl font-semibold text-red-700">{{ errorTitle }}</h1>
                <p class="text-sm text-slate-600">{{ errorMessage }}</p>
                <div class="pt-1">
                    <router-link
                        to="/login"
                        class="jt-button jt-button-outline inline-flex items-center justify-center"
                    >
                        ไปหน้าเข้าสู่ระบบ
                    </router-link>
                </div>
            </div>
        </section>
    </div>
</template>
