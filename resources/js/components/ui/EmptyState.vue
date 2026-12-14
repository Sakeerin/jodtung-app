<script setup>
import { Inbox } from 'lucide-vue-next';
import BaseButton from './BaseButton.vue';

defineProps({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: '',
    },
    actionLabel: {
        type: String,
        default: '',
    },
    tip: {
        type: String,
        default: '',
    },
});

const emit = defineEmits(['action']);
</script>

<template>
    <div class="jt-card-subtle flex flex-col items-center px-6 py-8 text-center">
        <div
            class="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-leaf-soft text-moss"
            aria-hidden="true"
        >
            <slot name="icon">
                <Inbox class="h-6 w-6" />
            </slot>
        </div>

        <h3 class="text-base font-semibold text-ink">
            {{ title }}
        </h3>

        <p v-if="description" class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
            {{ description }}
        </p>

        <div v-if="$slots.actions || actionLabel" class="mt-5 flex flex-wrap items-center justify-center gap-2">
            <slot name="actions">
                <BaseButton v-if="actionLabel" variant="primary" size="md" @click="emit('action')">
                    {{ actionLabel }}
                </BaseButton>
            </slot>
        </div>

        <p v-if="tip" class="mt-4 text-xs leading-relaxed text-muted">
            {{ tip }}
        </p>
    </div>
</template>
