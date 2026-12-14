<script setup>
import { computed } from 'vue';
import { useUiStore } from '../../stores/ui';
import { formatThaiDateTime } from '../../utils/date';

const props = defineProps({
    status: {
        type: Object,
        required: true,
    },
    loading: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['disconnect']);
const uiStore = useUiStore();

const formattedConnectedAt = computed(() => {
    if (!props.status?.connected_at) {
        return '';
    }

    const formatted = formatThaiDateTime(props.status.connected_at);
    return formatted && formatted !== '-' ? formatted : '';
});

const handleDisconnect = async () => {
    if (props.loading) {
        return;
    }

    const confirmed = await uiStore.confirm({
        title: 'ยกเลิกการเชื่อมต่อ LINE?',
        message: 'คุณจะไม่สามารถจดรายรับ-รายจ่ายผ่านแชท LINE ได้จนกว่าจะเชื่อมต่อใหม่',
        confirmLabel: 'ยกเลิกการเชื่อมต่อ',
        tone: 'danger',
    });

    if (confirmed) {
        emit('disconnect');
    }
};
</script>

<template>
    <section class="jt-card p-4">
        <h2 class="mb-3 text-lg font-semibold">สถานะการเชื่อมต่อ LINE</h2>

        <div
            class="rounded-lg border p-3"
            :class="
                status.is_connected
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
            "
        >
            <p class="font-medium">
                {{ status.is_connected ? 'เชื่อมต่อแล้ว' : 'ยังไม่เชื่อมต่อ' }}
            </p>
            <p v-if="status.is_connected && formattedConnectedAt" class="mt-0.5 text-sm text-slate-700">
                เชื่อมต่อเมื่อ {{ formattedConnectedAt }}
            </p>
        </div>

        <button
            v-if="status.is_connected"
            class="jt-button mt-3 border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
            type="button"
            :disabled="loading"
            @click="handleDisconnect"
        >
            {{ loading ? 'กำลังยกเลิก...' : 'ยกเลิกการเชื่อมต่อ' }}
        </button>
    </section>
</template>
