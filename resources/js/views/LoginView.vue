<script setup>
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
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
                    :disabled="authStore.loading"
                >
                    {{ authStore.loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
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
