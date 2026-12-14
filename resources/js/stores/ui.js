import { ref } from 'vue';
import { defineStore } from 'pinia';

const MAX_VISIBLE_TOASTS = 4;
const DEFAULT_DURATION_MS = 3600;
const ERROR_DURATION_MS = 5500;

let toastId = 1;

export const useUiStore = defineStore('ui', () => {
    const toasts = ref([]);
    const timers = new Map();

    const clearToastTimer = (id) => {
        const timer = timers.get(id);
        if (timer) {
            window.clearTimeout(timer);
            timers.delete(id);
        }
    };

    const removeToast = (id) => {
        clearToastTimer(id);
        toasts.value = toasts.value.filter((toast) => toast.id !== id);
    };

    const scheduleRemoval = (id, duration) => {
        clearToastTimer(id);
        if (duration > 0) {
            const timer = window.setTimeout(() => removeToast(id), duration);
            timers.set(id, timer);
        }
    };

    const pushToast = (payloadOrMessage, maybeType = 'info', maybeTimeout) => {
        const normalized =
            typeof payloadOrMessage === 'string'
                ? {
                      message: payloadOrMessage,
                      type: maybeType || 'info',
                      timeout: maybeTimeout,
                  }
                : payloadOrMessage || {};

        const type = normalized.type || 'info';
        const message = String(normalized.message ?? '').trim();

        if (!message) {
            return null;
        }

        const defaultTimeout = type === 'error' ? ERROR_DURATION_MS : DEFAULT_DURATION_MS;
        const timeout = normalized.timeout ?? defaultTimeout;

        // Deduplicate identical consecutive active messages (and active duplicates)
        const lastToast = toasts.value[toasts.value.length - 1];
        const duplicate =
            lastToast && lastToast.message === message && lastToast.type === type
                ? lastToast
                : toasts.value.find((item) => item.message === message && item.type === type);

        if (duplicate) {
            scheduleRemoval(duplicate.id, timeout);
            return duplicate.id;
        }

        while (toasts.value.length >= MAX_VISIBLE_TOASTS) {
            const oldest = toasts.value[0];
            if (!oldest) {
                break;
            }
            removeToast(oldest.id);
        }

        const id = toastId++;
        toasts.value.push({ id, type, message });
        scheduleRemoval(id, timeout);

        return id;
    };

    const toastSuccess = (message, timeout) => pushToast({ type: 'success', message, timeout });
    const toastError = (message, timeout) => pushToast({ type: 'error', message, timeout });
    const toastInfo = (message, timeout) => pushToast({ type: 'info', message, timeout });

    const quickAddOpen = ref(false);
    const editingTransaction = ref(null);

    const openQuickAdd = (transaction = null) => {
        editingTransaction.value = transaction;
        quickAddOpen.value = true;
    };

    const closeQuickAdd = () => {
        quickAddOpen.value = false;
        editingTransaction.value = null;
    };

    const confirmDialog = ref({
        open: false,
        title: '',
        message: '',
        confirmLabel: 'ยืนยัน',
        cancelLabel: 'ยกเลิก',
        tone: 'danger',
    });

    let confirmResolver = null;

    const confirm = ({
        title,
        message = '',
        confirmLabel = 'ยืนยัน',
        cancelLabel = 'ยกเลิก',
        tone = 'danger',
    }) => {
        if (confirmResolver) {
            const previousResolve = confirmResolver;
            confirmResolver = null;
            previousResolve(false);
        }

        confirmDialog.value = {
            open: true,
            title: title ?? '',
            message,
            confirmLabel,
            cancelLabel,
            tone,
        };

        return new Promise((resolve) => {
            confirmResolver = resolve;
        });
    };

    const resolveConfirm = (result) => {
        confirmDialog.value.open = false;

        if (confirmResolver) {
            const resolve = confirmResolver;
            confirmResolver = null;
            resolve(Boolean(result));
        }
    };

    return {
        toasts,
        removeToast,
        pushToast,
        toastSuccess,
        toastError,
        toastInfo,
        quickAddOpen,
        editingTransaction,
        openQuickAdd,
        closeQuickAdd,
        confirmDialog,
        confirm,
        resolveConfirm,
    };
});
