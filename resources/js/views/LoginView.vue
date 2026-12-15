<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
    getLiffIdToken,
    initLiff,
    isLiffConfigured,
    isLiffLoggedIn,
    loginWithLiff,
} from '../services/liff';
import { useAuthStore } from '../stores/auth';
import { useUiStore } from '../stores/ui';

const authStore = useAuthStore();
const uiStore = useUiStore();
const route = useRoute();
const router = useRouter();

const form = reactive({
    email: '',
    password: '',
});

const fieldErrors = reactive({
    email: '',
    password: '',
});

const showPassword = ref(false);
const liffConfigured = isLiffConfigured();
const liffLoading = ref(false);

const getSafeRedirect = (redirect) =>
    typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
        ? redirect
        : '/dashboard';

const registerLink = computed(() => {
    const redirect = route.query.redirect;
    return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
        ? { path: '/register', query: { redirect } }
        : '/register';
});

const clearFieldErrors = () => {
    fieldErrors.email = '';
    fieldErrors.password = '';
};

const firstError = (val) => (Array.isArray(val) ? val[0] || '' : val || '');

const exchangeLiffToken = async (idToken) => {
    liffLoading.value = true;

    try {
        await authStore.loginWithLiff(idToken);
        uiStore.toastSuccess('เข้าสู่ระบบด้วย LINE สำเร็จ');
        router.push(getSafeRedirect(route.query.redirect));
    } catch (error) {
        uiStore.toastError(
            error.response?.data?.message ||
                error.userMessage ||
                'เข้าสู่ระบบด้วย LINE ไม่สำเร็จ'
        );
    } finally {
        liffLoading.value = false;
    }
};

const handleLineLogin = async () => {
    liffLoading.value = true;

    try {
        const ready = await initLiff();
        if (!ready) {
            uiStore.toastError('ไม่สามารถเชื่อมต่อ LINE Login ได้ กรุณาลองใหม่อีกครั้ง');
            liffLoading.value = false;
            return;
        }

        if (isLiffLoggedIn()) {
            const idToken = getLiffIdToken();
            if (idToken) {
                await exchangeLiffToken(idToken);
                return;
            }
        }

        const started = await loginWithLiff(window.location.href);
        if (!started) {
            liffLoading.value = false;
        }
    } catch (error) {
        uiStore.toastError(
            error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถเข้าสู่ระบบด้วย LINE ได้'
        );
        liffLoading.value = false;
    }
};

onMounted(async () => {
    if (!liffConfigured) {
        return;
    }

    liffLoading.value = true;
    const ready = await initLiff();
    if (ready && isLiffLoggedIn()) {
        const idToken = getLiffIdToken();
        if (idToken) {
            await exchangeLiffToken(idToken);
            return;
        }
    }
    liffLoading.value = false;
});

const submit = async () => {
    clearFieldErrors();

    try {
        await authStore.login(form);
        uiStore.toastSuccess('เข้าสู่ระบบสำเร็จ');
        router.push(getSafeRedirect(route.query.redirect));
    } catch (error) {
        const errors = error.response?.data?.errors;
        if (error.response?.status === 422 && errors) {
            fieldErrors.email = firstError(errors.email);
            fieldErrors.password = firstError(errors.password);
        }

        uiStore.toastError(
            error.response?.data?.message || error.userMessage || 'เข้าสู่ระบบไม่สำเร็จ'
        );
    }
};
</script>

<template>
    <div class="mx-auto max-w-md pt-6">
        <section class="jt-card p-5">
            <h1 class="text-2xl font-semibold">เข้าสู่ระบบ</h1>
            <p class="mb-4 mt-1 text-sm text-slate-600">
                จัดการรายรับรายจ่ายผ่านแดชบอร์ดของจดตังค์
            </p>

            <div
                v-if="liffLoading"
                role="status"
                aria-live="polite"
                class="mb-4 flex items-center justify-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-4 text-sm font-medium text-emerald-900"
            >
                <span
                    aria-hidden="true"
                    class="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-[#06C755]"
                />
                <span>กำลังเข้าสู่ระบบด้วย LINE...</span>
            </div>

            <div v-else-if="liffConfigured" class="mb-5">
                <button
                    type="button"
                    class="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#06C755] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#05b34c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06C755] disabled:cursor-not-allowed disabled:opacity-60"
                    :disabled="authStore.loading || liffLoading"
                    @click="handleLineLogin"
                >
                    <svg
                        aria-hidden="true"
                        class="h-5 w-5 shrink-0 fill-current"
                        viewBox="0 0 24 24"
                    >
                        <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
                    </svg>
                    <span>เข้าสู่ระบบด้วย LINE</span>
                </button>

                <div class="relative my-5 flex items-center">
                    <div class="flex-grow border-t border-slate-200" />
                    <span class="mx-3 shrink-0 text-xs font-medium text-slate-500">
                        หรือเข้าสู่ระบบด้วยอีเมล
                    </span>
                    <div class="flex-grow border-t border-slate-200" />
                </div>
            </div>

            <form class="space-y-3" novalidate @submit.prevent="submit">
                <div>
                    <label for="login-email" class="mb-1 block text-sm font-medium">อีเมล</label>
                    <input
                        id="login-email"
                        v-model.trim="form.email"
                        type="email"
                        inputmode="email"
                        autocomplete="email"
                        class="jt-input"
                        :class="{ 'jt-input-error': fieldErrors.email }"
                        :aria-invalid="Boolean(fieldErrors.email)"
                        :aria-describedby="fieldErrors.email ? 'login-email-error' : undefined"
                        required
                        @input="fieldErrors.email = ''"
                    >
                    <p
                        v-if="fieldErrors.email"
                        id="login-email-error"
                        class="jt-field-error"
                    >
                        {{ fieldErrors.email }}
                    </p>
                </div>

                <div>
                    <label for="login-password" class="mb-1 block text-sm font-medium">รหัสผ่าน</label>
                    <div class="relative">
                        <input
                            id="login-password"
                            v-model="form.password"
                            :type="showPassword ? 'text' : 'password'"
                            autocomplete="current-password"
                            class="jt-input pr-16"
                            :class="{ 'jt-input-error': fieldErrors.password }"
                            :aria-invalid="Boolean(fieldErrors.password)"
                            :aria-describedby="fieldErrors.password ? 'login-password-error' : undefined"
                            required
                            @input="fieldErrors.password = ''"
                        >
                        <button
                            type="button"
                            class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                            :aria-label="showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
                            @click="showPassword = !showPassword"
                        >
                            {{ showPassword ? 'ซ่อน' : 'แสดง' }}
                        </button>
                    </div>
                    <p
                        v-if="fieldErrors.password"
                        id="login-password-error"
                        class="jt-field-error"
                    >
                        {{ fieldErrors.password }}
                    </p>
                </div>

                <button
                    class="jt-button jt-button-primary w-full"
                    type="submit"
                    :disabled="authStore.loading || liffLoading"
                >
                    {{ authStore.loading && !liffLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
                </button>
            </form>

            <p class="mt-4 text-sm text-slate-600">
                ยังไม่มีบัญชี?
                <router-link :to="registerLink" class="font-semibold text-emerald-800 underline-offset-2 hover:underline">
                    สมัครสมาชิก
                </router-link>
            </p>
        </section>
    </div>
</template>
