<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { ExternalLink } from 'lucide-vue-next';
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
    polling: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['generate', 'expired']);

const botId = (import.meta.env.VITE_LINE_BOT_ID || '').trim().replace(/^@/, '');

const uiStore = useUiStore();
const copied = ref(false);
const nowMs = ref(Date.now());
const fallbackExpiresAtMs = ref(0);
let copyResetTimer = null;
let countdownTimer = null;
let expiredEmitted = false;

const clearCopyTimer = () => {
    if (copyResetTimer) {
        window.clearTimeout(copyResetTimer);
        copyResetTimer = null;
    }
};

const clearCountdownTimer = () => {
    if (countdownTimer) {
        window.clearInterval(countdownTimer);
        countdownTimer = null;
    }
};

const resolveTargetTimestamp = () => {
    if (!props.code) {
        return 0;
    }

    if (props.expiresAt) {
        const parsed = Date.parse(props.expiresAt);
        if (!Number.isNaN(parsed)) {
            return parsed;
        }
    }

    return fallbackExpiresAtMs.value;
};

const remainingSeconds = computed(() => {
    const target = resolveTargetTimestamp();
    if (!target) {
        return 0;
    }

    return Math.max(0, Math.floor((target - nowMs.value) / 1000));
});

const isExpired = computed(() => Boolean(props.code) && remainingSeconds.value === 0);

const countdownLabel = computed(() => {
    const minutes = Math.floor(remainingSeconds.value / 60);
    const seconds = remainingSeconds.value % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
});

const lineDeepLink = computed(() => {
    if (!props.code) {
        return 'https://line.me/R/';
    }

    if (botId) {
        return `https://line.me/R/oaMessage/@${botId}/?${encodeURIComponent(props.code)}`;
    }

    return 'https://line.me/R/';
});

const syncCountdown = () => {
    clearCountdownTimer();
    expiredEmitted = false;

    if (!props.code) {
        fallbackExpiresAtMs.value = 0;
        return;
    }

    nowMs.value = Date.now();
    if (!props.expiresAt || Number.isNaN(Date.parse(props.expiresAt))) {
        fallbackExpiresAtMs.value = nowMs.value + 10 * 60 * 1000;
    }

    countdownTimer = window.setInterval(() => {
        nowMs.value = Date.now();
        if (remainingSeconds.value === 0 && !expiredEmitted) {
            expiredEmitted = true;
            clearCountdownTimer();
            emit('expired');
        }
    }, 1000);
};

watch(
    () => props.code,
    () => {
        copied.value = false;
        clearCopyTimer();
        syncCountdown();
    },
    { immediate: true }
);

watch(
    () => props.expiresAt,
    () => {
        if (props.code) {
            syncCountdown();
        }
    }
);

onBeforeUnmount(() => {
    clearCopyTimer();
    clearCountdownTimer();
});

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
            class="rounded-xl border p-4"
            :class="isExpired ? 'border-amber-200 bg-amber-50/80' : 'border-emerald-200 bg-emerald-50'"
        >
            <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-sm text-slate-700">
                    ส่งรหัสนี้ในแชท LINE ของบอทจดตังค์เพื่อผูกบัญชี
                </p>

                <span
                    v-if="isExpired"
                    class="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                >
                    รหัสหมดอายุแล้ว
                </span>
                <span
                    v-else
                    class="jt-money inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                >
                    {{ countdownLabel }}
                </span>
            </div>

            <div class="mt-2 flex flex-wrap items-center justify-between gap-3">
                <p
                    class="jt-money font-mono text-2xl font-semibold tracking-wider"
                    :class="isExpired ? 'text-slate-400 line-through' : 'text-emerald-800'"
                >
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

            <div v-if="!isExpired" class="mt-3 flex flex-wrap items-center gap-2">
                <a
                    :href="lineDeepLink"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center justify-center gap-2 rounded-xl bg-[#06C755] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#05b34c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06C755]"
                >
                    <span>{{ botId ? 'ส่งรหัสในแอป LINE ทันที' : 'เปิดแอป LINE' }}</span>
                    <ExternalLink class="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
            </div>

            <div
                v-if="polling && !isExpired"
                class="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-800"
            >
                <span class="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#06C755] opacity-75" />
                    <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#06C755]" />
                </span>
                <span>กำลังรอการยืนยันจาก LINE อัตโนมัติ...</span>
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
            :class="{ 'ring-2 ring-emerald-500/40 ring-offset-2': isExpired }"
            type="button"
            :disabled="loading"
            @click="emit('generate')"
        >
            {{ loading ? 'กำลังสร้างรหัส...' : code ? 'สร้างรหัสใหม่' : 'สร้างรหัสเชื่อมต่อ' }}
        </button>
    </section>
</template>
