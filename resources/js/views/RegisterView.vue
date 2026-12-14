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
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
});

const fieldErrors = reactive({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
});

const showPassword = ref(false);
const showPasswordConfirmation = ref(false);

const loginLink = computed(() => {
    const redirect = route.query.redirect;
    return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
        ? { path: '/login', query: { redirect } }
        : '/login';
});

const clearFieldErrors = () => {
    fieldErrors.name = '';
    fieldErrors.email = '';
    fieldErrors.password = '';
    fieldErrors.password_confirmation = '';
};

const firstError = (val) => (Array.isArray(val) ? val[0] || '' : val || '');

const submit = async () => {
    clearFieldErrors();

    try {
        const data = await authStore.register(form);
        authStore.setOnboardingConnectionCode(data?.data?.connection_code || '');
        uiStore.toastSuccess('สมัครสมาชิกสำเร็จ! เชื่อมต่อ LINE เพื่อเริ่มจดผ่านแชทได้เลย');
        router.push({ path: '/line-connection', query: { welcome: '1' } });
    } catch (error) {
        const errors = error.response?.data?.errors;
        if (error.response?.status === 422 && errors) {
            fieldErrors.name = firstError(errors.name);
            fieldErrors.email = firstError(errors.email);
            fieldErrors.password = firstError(errors.password);
            fieldErrors.password_confirmation = firstError(errors.password_confirmation);
        }

        uiStore.toastError(
            error.response?.data?.message || error.userMessage || 'สมัครสมาชิกไม่สำเร็จ'
        );
    }
};
</script>

<template>
    <div class="mx-auto max-w-md pt-6">
        <section class="jt-card p-5">
            <h1 class="text-2xl font-semibold">สมัครสมาชิก</h1>
            <p class="mb-4 mt-1 text-sm text-slate-600">
                เริ่มต้นใช้งานบอทจดตังค์และเชื่อมต่อ LINE ได้ทันที
            </p>

            <form class="space-y-3" novalidate @submit.prevent="submit">
                <div>
                    <label for="register-name" class="mb-1 block text-sm font-medium">ชื่อ</label>
                    <input
                        id="register-name"
                        v-model.trim="form.name"
                        type="text"
                        autocomplete="name"
                        class="jt-input"
                        :class="{ 'jt-input-error': fieldErrors.name }"
                        :aria-invalid="Boolean(fieldErrors.name)"
                        :aria-describedby="fieldErrors.name ? 'register-name-error' : undefined"
                        required
                        @input="fieldErrors.name = ''"
                    >
                    <p
                        v-if="fieldErrors.name"
                        id="register-name-error"
                        class="jt-field-error"
                    >
                        {{ fieldErrors.name }}
                    </p>
                </div>

                <div>
                    <label for="register-email" class="mb-1 block text-sm font-medium">อีเมล</label>
                    <input
                        id="register-email"
                        v-model.trim="form.email"
                        type="email"
                        inputmode="email"
                        autocomplete="email"
                        class="jt-input"
                        :class="{ 'jt-input-error': fieldErrors.email }"
                        :aria-invalid="Boolean(fieldErrors.email)"
                        :aria-describedby="fieldErrors.email ? 'register-email-error' : undefined"
                        required
                        @input="fieldErrors.email = ''"
                    >
                    <p
                        v-if="fieldErrors.email"
                        id="register-email-error"
                        class="jt-field-error"
                    >
                        {{ fieldErrors.email }}
                    </p>
                </div>

                <div>
                    <label for="register-password" class="mb-1 block text-sm font-medium">รหัสผ่าน</label>
                    <div class="relative">
                        <input
                            id="register-password"
                            v-model="form.password"
                            :type="showPassword ? 'text' : 'password'"
                            autocomplete="new-password"
                            class="jt-input pr-16"
                            :class="{ 'jt-input-error': fieldErrors.password }"
                            :aria-invalid="Boolean(fieldErrors.password)"
                            :aria-describedby="fieldErrors.password ? 'register-password-error' : undefined"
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
                        id="register-password-error"
                        class="jt-field-error"
                    >
                        {{ fieldErrors.password }}
                    </p>
                </div>

                <div>
                    <label
                        for="register-password-confirmation"
                        class="mb-1 block text-sm font-medium"
                    >
                        ยืนยันรหัสผ่าน
                    </label>
                    <div class="relative">
                        <input
                            id="register-password-confirmation"
                            v-model="form.password_confirmation"
                            :type="showPasswordConfirmation ? 'text' : 'password'"
                            autocomplete="new-password"
                            class="jt-input pr-16"
                            :class="{ 'jt-input-error': fieldErrors.password_confirmation }"
                            :aria-invalid="Boolean(fieldErrors.password_confirmation)"
                            :aria-describedby="
                                fieldErrors.password_confirmation
                                    ? 'register-password-confirmation-error'
                                    : undefined
                            "
                            required
                            @input="fieldErrors.password_confirmation = ''"
                        >
                        <button
                            type="button"
                            class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                            :aria-label="showPasswordConfirmation ? 'ซ่อนการยืนยันรหัสผ่าน' : 'แสดงการยืนยันรหัสผ่าน'"
                            @click="showPasswordConfirmation = !showPasswordConfirmation"
                        >
                            {{ showPasswordConfirmation ? 'ซ่อน' : 'แสดง' }}
                        </button>
                    </div>
                    <p
                        v-if="fieldErrors.password_confirmation"
                        id="register-password-confirmation-error"
                        class="jt-field-error"
                    >
                        {{ fieldErrors.password_confirmation }}
                    </p>
                </div>

                <button
                    class="jt-button jt-button-primary w-full"
                    type="submit"
                    :disabled="authStore.loading"
                >
                    {{ authStore.loading ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก' }}
                </button>
            </form>

            <p class="mt-4 text-sm text-slate-600">
                มีบัญชีอยู่แล้ว?
                <router-link :to="loginLink" class="font-semibold text-emerald-800 underline-offset-2 hover:underline">
                    เข้าสู่ระบบ
                </router-link>
            </p>
        </section>
    </div>
</template>
