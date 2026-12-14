<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppHeader from './components/layout/AppHeader.vue';
import BottomNav from './components/layout/BottomNav.vue';
import ToastStack from './components/ui/ToastStack.vue';
import { useAuthStore } from './stores/auth';

const authStore = useAuthStore();
const route = useRoute();
const router = useRouter();

const routerReady = ref(false);
router.isReady().finally(() => {
    routerReady.value = true;
});

const isBootstrapping = computed(
    () => Boolean(authStore.token) && (!authStore.userFetchAttempted || !routerReady.value),
);
const showNavigation = computed(() => !isBootstrapping.value && route.meta.requiresAuth === true);
</script>

<template>
    <div class="jt-shell">
        <ToastStack />
        <AppHeader v-if="showNavigation" />
        <main>
            <div
                v-if="isBootstrapping"
                class="mx-auto flex min-h-[60vh] max-w-sm items-center justify-center"
                role="status"
                aria-live="polite"
            >
                <div class="jt-card flex w-full flex-col items-center gap-3 p-6 text-center">
                    <span
                        aria-hidden="true"
                        class="h-6 w-6 animate-spin rounded-full border-2 border-leaf-soft border-t-moss"
                    ></span>
                    <p class="text-sm font-medium text-muted">กำลังเตรียมข้อมูล...</p>
                </div>
            </div>
            <router-view v-else />
        </main>
        <BottomNav v-if="showNavigation" />
    </div>
</template>
