<script setup>
import { onUnmounted, watch } from 'vue';
import { X } from 'lucide-vue-next';

const props = defineProps({
    open: {
        type: Boolean,
        required: true,
    },
    title: {
        type: String,
        default: '',
    },
});

const emit = defineEmits(['close']);

let previousBodyOverflow = '';

const handleKeydown = (event) => {
    if (event.key === 'Escape' && props.open) {
        event.preventDefault();
        emit('close');
    }
};

const lockBodyScroll = () => {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
};

const unlockBodyScroll = () => {
    document.body.style.overflow = previousBodyOverflow;
};

watch(
    () => props.open,
    (isOpen) => {
        if (isOpen) {
            lockBodyScroll();
            window.addEventListener('keydown', handleKeydown);
        } else {
            unlockBodyScroll();
            window.removeEventListener('keydown', handleKeydown);
        }
    },
    { immediate: true },
);

onUnmounted(() => {
    unlockBodyScroll();
    window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
    <Teleport to="body">
        <Transition name="sheet-backdrop">
            <div
                v-if="open"
                class="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px]"
                aria-hidden="true"
                @click="emit('close')"
            />
        </Transition>
        <Transition name="sheet-panel">
            <div
                v-if="open"
                class="pointer-events-none fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    :aria-label="title || undefined"
                    class="pointer-events-auto relative w-full max-h-[90dvh] overflow-y-auto rounded-t-3xl border border-[#cfe2ce] bg-card shadow-2xl md:max-w-lg md:rounded-3xl"
                    style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px))"
                >
                    <div class="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[#cfe2ce] md:hidden" aria-hidden="true" />

                    <div class="flex items-center justify-between gap-3 border-b border-[#e2efe2] px-5 py-3.5">
                        <h2 v-if="title" class="text-base font-semibold text-ink">
                            {{ title }}
                        </h2>
                        <span v-else />
                        <button
                            type="button"
                            class="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition hover:bg-moss/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-moss focus-visible:outline-offset-2"
                            aria-label="ปิด"
                            @click="emit('close')"
                        >
                            <X class="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>

                    <div class="px-5 pt-4">
                        <slot />
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>
