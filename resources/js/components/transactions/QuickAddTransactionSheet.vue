<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import BottomSheet from '../ui/BottomSheet.vue';
import TransactionForm from './TransactionForm.vue';
import { useCategoryStore } from '../../stores/category';
import { useDashboardStore } from '../../stores/dashboard';
import { useTransactionStore } from '../../stores/transaction';
import { useUiStore } from '../../stores/ui';

const route = useRoute();
const uiStore = useUiStore();
const categoryStore = useCategoryStore();
const transactionStore = useTransactionStore();
const dashboardStore = useDashboardStore();

const formRef = ref(null);
const submitting = ref(false);
const formErrors = ref({});

const extractFieldErrors = (error) => {
    const rawErrors = error?.response?.data?.errors;
    if (!rawErrors || typeof rawErrors !== 'object') {
        return {};
    }

    return Object.fromEntries(
        Object.entries(rawErrors).map(([key, messages]) => [
            key,
            Array.isArray(messages) ? messages[0] : String(messages),
        ]),
    );
};

watch(
    () => uiStore.quickAddOpen,
    (isOpen) => {
        if (isOpen) {
            formErrors.value = {};
            categoryStore.fetchCategories().catch(() => {
                uiStore.toastError('ไม่สามารถโหลดหมวดหมู่ได้ กรุณาลองใหม่อีกครั้ง');
            });
        }
    },
);

const refreshActiveViews = async (targetPage = transactionStore.pagination.current_page || 1) => {
    const tasks = [];

    if (dashboardStore.summary || route.path === '/dashboard') {
        tasks.push(dashboardStore.fetchDashboard(dashboardStore.period));
    }

    if (route.path === '/history') {
        const activePeriod = route.query.period || dashboardStore.period || 'summary_month';
        tasks.push(
            transactionStore.fetchTransactions({
                period: activePeriod,
                page: targetPage,
            }),
        );
    }

    if (tasks.length) {
        await Promise.allSettled(tasks);
    }
};

const handleClose = () => {
    if (submitting.value) {
        return;
    }

    formErrors.value = {};
    uiStore.closeQuickAdd();
};

const handleSubmit = async (payload) => {
    if (submitting.value) {
        return;
    }

    submitting.value = true;
    formErrors.value = {};

    const editingId = uiStore.editingTransaction?.id;

    try {
        if (editingId) {
            await transactionStore.updateTransaction(editingId, payload);
            uiStore.toastSuccess('แก้ไขรายการสำเร็จ');
        } else {
            await transactionStore.createTransaction(payload);
            uiStore.toastSuccess('เพิ่มรายการสำเร็จ');
        }

        await refreshActiveViews();
        formRef.value?.resetForm();
        uiStore.closeQuickAdd();
    } catch (error) {
        if (error.response?.status === 422) {
            formErrors.value = extractFieldErrors(error);
        }

        uiStore.toastError(
            error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถบันทึกรายการได้',
        );
    } finally {
        submitting.value = false;
    }
};

const handleDelete = async (tx) => {
    const target = tx || uiStore.editingTransaction;
    if (!target?.id || submitting.value) {
        return;
    }

    const confirmed = await uiStore.confirm({
        title: 'ลบรายการนี้?',
        message: 'การลบรายการไม่สามารถย้อนกลับได้',
        confirmLabel: 'ลบรายการ',
        tone: 'danger',
    });

    if (!confirmed) {
        return;
    }

    submitting.value = true;
    const currentPage = transactionStore.pagination.current_page || 1;
    const remainingAfterDelete = transactionStore.transactions.length - 1;

    try {
        await transactionStore.deleteTransaction(target.id);

        const targetPage =
            currentPage > 1 && remainingAfterDelete <= 0 ? currentPage - 1 : currentPage;
        await refreshActiveViews(targetPage);

        if (
            route.path === '/history' &&
            transactionStore.transactions.length === 0 &&
            transactionStore.pagination.current_page > 1
        ) {
            const activePeriod = route.query.period || dashboardStore.period || 'summary_month';
            await transactionStore.fetchTransactions({
                period: activePeriod,
                page: transactionStore.pagination.current_page - 1,
            });
        }

        uiStore.toastSuccess('ลบรายการสำเร็จ');
        formRef.value?.resetForm();
        uiStore.closeQuickAdd();
    } catch (error) {
        uiStore.toastError(
            error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถลบรายการได้',
        );
    } finally {
        submitting.value = false;
    }
};
</script>

<template>
    <BottomSheet
        :open="uiStore.quickAddOpen"
        :title="uiStore.editingTransaction ? 'แก้ไขรายการ' : 'จดรายการใหม่'"
        @close="handleClose"
    >
        <TransactionForm
            ref="formRef"
            :categories="categoryStore.categories"
            :initial-value="uiStore.editingTransaction"
            :submitting="submitting"
            :errors="formErrors"
            @submit="handleSubmit"
            @cancel="handleClose"
            @delete="handleDelete"
        />
    </BottomSheet>
</template>
