<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import { useUiStore } from '../../stores/ui';

const authStore = useAuthStore();
const uiStore = useUiStore();
const router = useRouter();
const isLoggingOut = ref(false);

const onLogout = async () => {
    if (authStore.loading || isLoggingOut.value) {
        return;
    }

    isLoggingOut.value = true;

    try {
        await authStore.logout();
        uiStore.toastInfo('ออกจากระบบแล้ว');
        router.push('/login');
    } finally {
        isLoggingOut.value = false;
    }
};
</script>

<template>
    <header class="jt-card mb-4 flex items-center justify-between gap-3 px-4 py-3">
        <div class="min-w-0 flex-1">
            <p class="text-xs font-semibold tracking-wide text-moss">จดตังค์ · JodTung</p>
            <h1
                class="truncate text-base font-semibold sm:text-lg"
                :title="authStore.user?.name ?? 'ผู้ใช้งาน'"
            >
                สวัสดี, {{ authStore.user?.name ?? 'ผู้ใช้งาน' }}
            </h1>
            <p
                v-if="authStore.user?.email"
                class="truncate text-xs text-muted"
                :title="authStore.user.email"
            >
                {{ authStore.user.email }}
            </p>
        </div>
        <button
            class="jt-button jt-button-outline min-h-[40px] shrink-0 px-3 py-1.5 text-sm"
            type="button"
            :disabled="authStore.loading || isLoggingOut"
            @click="onLogout"
        >
            {{ isLoggingOut ? 'กำลังออก...' : 'ออกจากระบบ' }}
        </button>
    </header>
</template>
