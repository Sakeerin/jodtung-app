<script setup>
import { onUnmounted, watch } from 'vue';
import { AlertTriangle } from 'lucide-vue-next';
import { useUiStore } from '../../stores/ui';
import BaseButton from './BaseButton.vue';

const uiStore = useUiStore();

const handleKeydown = (event) => {
    if (event.key === 'Escape' && uiStore.confirmDialog.open) {
        event.preventDefault();
        uiStore.resolveConfirm(false);
    }
};

watch(
    () => uiStore.confirmDialog.open,
    (isOpen) => {
        if (isOpen) {
            window.addEventListener('keydown', handleKeydown);
        } else {
            window.removeEventListener('keydown', handleKeydown);
        }
    },
    { immediate: true },
);

onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
    <Teleport to="body">
        <Transition name="sheet-backdrop">
            <div
                v-if="uiStore.confirmDialog.open"
                class="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px]"
                aria-hidden="true"
                @click="uiStore.resolveConfirm(false)"
            />
        </Transition>
        <Transition name="sheet-panel">
            <div
                v-if="uiStore.confirmDialog.open"
                class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
            >
                <div
                    role="alertdialog"
                    aria-modal="true"
                    :aria-labelledby="uiStore.confirmDialog.title ? 'jt-confirm-title' : undefined"
                    :aria-describedby="uiStore.confirmDialog.message ? 'jt-confirm-message' : undefined"
                    class="pointer-events-auto w-full max-w-sm rounded-3xl border border-[#cfe2ce] bg-card p-6 shadow-2xl"
                >
                    <div class="flex items-start gap-3.5">
                        <span
                            class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                            :class="
                                uiStore.confirmDialog.tone === 'danger'
                                    ? 'bg-danger/10 text-danger'
                                    : 'bg-leaf-soft text-moss'
                            "
                            aria-hidden="true"
                        >
                            <AlertTriangle class="h-5 w-5" />
                        </span>
                        <div class="min-w-0 flex-1">
                            <h2 id="jt-confirm-title" class="text-base font-semibold text-ink">
                                {{ uiStore.confirmDialog.title }}
                            </h2>
                            <p
                                v-if="uiStore.confirmDialog.message"
                                id="jt-confirm-message"
                                class="mt-1.5 text-sm leading-relaxed text-muted"
                            >
                                {{ uiStore.confirmDialog.message }}
                            </p>
                        </div>
                    </div>

                    <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <BaseButton
                            variant="secondary"
                            size="md"
                            @click="uiStore.resolveConfirm(false)"
                        >
                            {{ uiStore.confirmDialog.cancelLabel || 'ยกเลิก' }}
                        </BaseButton>
                        <BaseButton
                            :variant="uiStore.confirmDialog.tone === 'danger' ? 'danger' : 'primary'"
                            size="md"
                            @click="uiStore.resolveConfirm(true)"
                        >
                            {{ uiStore.confirmDialog.confirmLabel || 'ยืนยัน' }}
                        </BaseButton>
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>
