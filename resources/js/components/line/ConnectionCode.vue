<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useUiStore } from '../../stores/ui';
import { formatThaiDateTime } from '../../utils/date';

const props = defineProps({
    code: {
        type: String,
        default: '',
    },
    expiresAt: {
        type: String,
        default: '',
    },
    loading: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['generate']);

const uiStore = useUiStore();
const copied = ref(false);
let copyResetTimer = null;

const clearCopyTimer = () => {
    if (copyResetTimer) {
        window.clearTimeout(copyResetTimer);
        copyResetTimer = null;
    }
};

watch(
    () => props.code,
    () => {
        copied.value = false;
        clearCopyTimer();
    }
);

onBeforeUnmount(clearCopyTimer);

const expiryLabel = computed(() => {
    if (!props.expiresAt) {
        return 'รหัสพร้อมใช้งาน (หมดอายุใน 10 นาที)';
    }

    const formatted = formatThaiDateTime(props.expiresAt);
    return formatted && formatted !== '-'
        ? `หมดอายุ: ${formatted}`
        : 'รหัสพร้อมใช้งาน (หมดอายุใน 10 นาที)';
});

const fallbackCopyText = (text) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (!ok) {
        throw new Error('Copy failed');
    }
};

const copyCode = async () => {
    if (!props.code) {
        return;
    }

    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(props.code);
        } else {
            fallbackCopyText(props.code);
        }

        copied.value = true;
        clearCopyTimer();
        copyResetTimer = window.setTimeout(() => {
            copied.value = false;
            copyResetTimer = null;
        }, 2200);
        uiStore.toastSuccess('คัดลอกรหัสเชื่อมต่อแล้ว');
    } catch {
        try {
            fallbackCopyText(props.code);
            copied.value = true;
            clearCopyTimer();
            copyResetTimer = window.setTimeout(() => {
                copied.value = false;
                copyResetTimer = null;
            }, 2200);
            uiStore.toastSuccess('คัดลอกรหัสเชื่อมต่อแล้ว');
        } catch {
            uiStore.toastError('ไม่สามารถคัดลอกรหัสอัตโนมัติได้ กรุณาคัดลอกด้วยตนเอง');
        }
    }
};
</script>

<template>
    <section class="jt-card p-4">
        <h2 class="mb-3 text-lg font-semibold">รหัสเชื่อมต่อ LINE</h2>

        <div
            v-if="code"
            class="rounded-xl border border-emerald-200 bg-emerald-50 p-4"
        >
            <p class="text-sm text-slate-700">
                ส่งรหัสนี้ในแชท LINE ของบอทจดตังค์เพื่อผูกบัญชี
            </p>

            <div class="mt-2 flex flex-wrap items-center justify-between gap-3">
                <p class="jt-money font-mono text-2xl font-semibold tracking-wider text-emerald-800">
                    {{ code }}
                </p>

                <button
                    type="button"
                    class="jt-button jt-button-outline inline-flex items-center justify-center text-sm"
                    @click="copyCode"
                >
                    {{ copied ? 'คัดลอกแล้ว ✓' : 'คัดลอกรหัส' }}
                </button>
            </div>

            <p class="mt-2 text-xs text-slate-600">
                {{ expiryLabel }}
            </p>
        </div>

        <p v-else class="mb-3 text-sm text-slate-600">
            กดสร้างรหัสเชื่อมต่อ แล้วส่งรหัสที่ได้ในแชท LINE ของบอทจดตังค์
        </p>

        <button
            class="jt-button jt-button-primary mt-3"
            type="button"
            :disabled="loading"
            @click="emit('generate')"
        >
            {{ loading ? 'กำลังสร้างรหัส...' : code ? 'สร้างรหัสใหม่' : 'สร้างรหัสเชื่อมต่อ' }}
        </button>
    </section>
</template>
