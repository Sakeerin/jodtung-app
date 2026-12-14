<script setup>
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-vue-next';
import { useUiStore } from '../../stores/ui';

const uiStore = useUiStore();

const toneClass = (type) => {
    if (type === 'success') {
        return 'jt-toast-success';
    }

    if (type === 'error') {
        return 'jt-toast-error';
    }

    return 'jt-toast-info';
};

const toneIconComponent = (type) => {
    if (type === 'success') {
        return CheckCircle2;
    }

    if (type === 'error') {
        return AlertCircle;
    }

    return Info;
};
</script>

<template>
    <div
        class="jt-toast-wrap pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto w-full max-w-xl px-3"
        style="padding-top: max(0.75rem, calc(env(safe-area-inset-top, 0px) + 0.5rem))"
    >
        <TransitionGroup name="toast" tag="div" class="space-y-2">
            <div
                v-for="toast in uiStore.toasts"
                :key="toast.id"
                class="jt-toast pointer-events-auto"
                :class="toneClass(toast.type)"
                :role="toast.type === 'error' ? 'alert' : 'status'"
                :aria-live="toast.type === 'error' ? 'assertive' : 'polite'"
                aria-atomic="true"
            >
                <div class="flex min-w-0 flex-1 items-center gap-2.5">
                    <span
                        aria-hidden="true"
                        class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/70"
                    >
                        <component :is="toneIconComponent(toast.type)" class="h-4 w-4" />
                    </span>
                    <p class="min-w-0 flex-1 break-words text-sm font-medium">
                        {{ toast.message }}
                    </p>
                </div>
                <button
                    type="button"
                    class="jt-toast-close min-h-11 min-w-11"
                    aria-label="ปิดการแจ้งเตือน"
                    @click="uiStore.removeToast(toast.id)"
                >
                    <X class="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </TransitionGroup>
    </div>
</template>
