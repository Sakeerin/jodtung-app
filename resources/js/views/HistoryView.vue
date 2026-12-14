<script setup>
import { onMounted, ref, watch } from 'vue';
import { listCategoriesApi } from '../api/category';
import TransactionForm from '../components/transactions/TransactionForm.vue';
import TransactionItem from '../components/transactions/TransactionItem.vue';
import { useTransactionStore } from '../stores/transaction';
import { useUiStore } from '../stores/ui';

const transactionStore = useTransactionStore();
const uiStore = useUiStore();

const formRef = ref(null);
const categories = ref({ income: [], expense: [] });
const period = ref('summary_month');
const editingTransaction = ref(null);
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

const fetchPageData = async (page = 1) => {
    await transactionStore.fetchTransactions({ period: period.value, page });
};

const onStartEdit = (transaction) => {
    formErrors.value = {};
    editingTransaction.value = transaction;
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

const onCancelEdit = () => {
    formErrors.value = {};
    editingTransaction.value = null;
};

const submitTransaction = async (payload) => {
    if (submitting.value) {
        return;
    }

    submitting.value = true;
    formErrors.value = {};

    try {
        if (editingTransaction.value) {
            await transactionStore.updateTransaction(editingTransaction.value.id, payload);
            uiStore.toastSuccess('แก้ไขรายการสำเร็จ');
            editingTransaction.value = null;
        } else {
            await transactionStore.createTransaction(payload);
            uiStore.toastSuccess('เพิ่มรายการสำเร็จ');
            formRef.value?.resetForm();
        }

        await fetchPageData(transactionStore.pagination.current_page || 1);
    } catch (error) {
        if (error.response?.status === 422) {
            formErrors.value = extractFieldErrors(error);
        }
        uiStore.toastError(error.response?.data?.message || error.userMessage || 'ไม่สามารถบันทึกรายการได้');
    } finally {
        submitting.value = false;
    }
};

const deleteTransaction = async (transaction) => {
    if (!window.confirm('ต้องการลบรายการนี้ใช่หรือไม่?')) {
        return;
    }

    const currentPage = transactionStore.pagination.current_page || 1;
    const remainingAfterDelete = transactionStore.transactions.length - 1;

    try {
        await transactionStore.deleteTransaction(transaction.id);

        if (editingTransaction.value?.id === transaction.id) {
            editingTransaction.value = null;
            formErrors.value = {};
        }

        const targetPage = currentPage > 1 && remainingAfterDelete <= 0 ? currentPage - 1 : currentPage;
        await fetchPageData(targetPage);

        if (transactionStore.transactions.length === 0 && transactionStore.pagination.current_page > 1) {
            await fetchPageData(transactionStore.pagination.current_page - 1);
        }

        uiStore.toastSuccess('ลบรายการสำเร็จ');
    } catch (error) {
        uiStore.toastError(error.response?.data?.message || error.userMessage || 'ไม่สามารถลบรายการได้');
    }
};

watch(period, () => fetchPageData(1));

onMounted(async () => {
    const [categoriesResult] = await Promise.allSettled([listCategoriesApi(), fetchPageData(1)]);

    if (categoriesResult.status === 'fulfilled' && categoriesResult.value?.data) {
        categories.value = categoriesResult.value.data;
    } else if (categoriesResult.status === 'rejected') {
        uiStore.toastError('ไม่สามารถโหลดหมวดหมู่ได้ กรุณาลองใหม่อีกครั้ง');
    }
});
</script>

<template>
    <section>
        <div class="jt-card mb-4 p-3">
            <label for="history-period" class="mb-1 block text-sm font-medium">ช่วงเวลา</label>
            <select id="history-period" v-model="period" class="jt-select">
                <option value="summary_today">วันนี้</option>
                <option value="summary_week">สัปดาห์นี้</option>
                <option value="summary_month">เดือนนี้</option>
                <option value="summary_all">ทั้งหมด</option>
            </select>
        </div>

        <TransactionForm
            ref="formRef"
            :categories="categories"
            :initial-value="editingTransaction"
            :submitting="submitting"
            :errors="formErrors"
            @submit="submitTransaction"
            @cancel="onCancelEdit"
        />

        <div v-if="transactionStore.loading" role="status" class="space-y-3">
            <div v-for="n in 3" :key="n" class="jt-card animate-pulse p-4">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex-1 space-y-2">
                        <div class="h-4 w-36 rounded bg-emerald-100" />
                        <div class="h-3 w-48 rounded bg-emerald-50" />
                        <div class="h-3 w-24 rounded bg-emerald-50" />
                    </div>
                    <div class="h-6 w-24 rounded bg-emerald-100" />
                </div>
            </div>
            <p class="sr-only">กำลังโหลดรายการ...</p>
        </div>

        <div
            v-else-if="transactionStore.error && !transactionStore.transactions.length"
            role="alert"
            class="jt-card p-4 text-sm"
        >
            <p class="font-medium text-expense">โหลดรายการไม่สำเร็จ</p>
            <p class="mt-1 text-muted">{{ transactionStore.error }}</p>
            <button
                type="button"
                class="jt-button jt-button-outline mt-3 text-sm"
                @click="fetchPageData(transactionStore.pagination.current_page || 1)"
            >
                ลองใหม่อีกครั้ง
            </button>
        </div>

        <section v-else class="space-y-3">
            <TransactionItem
                v-for="transaction in transactionStore.transactions"
                :key="transaction.id"
                :transaction="transaction"
                @edit="onStartEdit"
                @delete="deleteTransaction"
            />

            <div v-if="!transactionStore.transactions.length" class="jt-card p-6 text-center text-sm text-muted">
                ยังไม่มีรายการในช่วงเวลานี้
            </div>
        </section>

        <div
            v-if="transactionStore.pagination.last_page > 1"
            class="mt-4 flex items-center justify-between gap-2"
        >
            <button
                class="jt-button jt-button-outline"
                type="button"
                :disabled="transactionStore.loading || transactionStore.pagination.current_page <= 1"
                @click="fetchPageData(transactionStore.pagination.current_page - 1)"
            >
                ก่อนหน้า
            </button>

            <p class="jt-money text-sm text-muted">
                หน้า {{ transactionStore.pagination.current_page }} / {{ transactionStore.pagination.last_page }}
            </p>

            <button
                class="jt-button jt-button-outline"
                type="button"
                :disabled="
                    transactionStore.loading ||
                    transactionStore.pagination.current_page >= transactionStore.pagination.last_page
                "
                @click="fetchPageData(transactionStore.pagination.current_page + 1)"
            >
                ถัดไป
            </button>
        </div>
    </section>
</template>
