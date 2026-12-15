import { ref } from 'vue';
import { defineStore } from 'pinia';
import {
    createTransactionApi,
    deleteTransactionApi,
    listTransactionsApi,
    updateTransactionApi,
} from '../api/transaction';
import { useGroupStore } from './group';
import { useUiStore } from './ui';

const createDefaultPagination = () => ({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
});

export const useTransactionStore = defineStore('transaction', () => {
    const transactions = ref([]);
    const pagination = ref(createDefaultPagination());
    const loading = ref(false);
    const error = ref(null);

    let latestRequestId = 0;

    const fetchTransactions = async (params = {}) => {
        const requestId = ++latestRequestId;
        loading.value = true;
        error.value = null;

        try {
            const groupId = useGroupStore().activeGroupId;
            const queryParams =
                groupId != null && params.group_id === undefined
                    ? { ...params, group_id: groupId }
                    : params;
            const { data } = await listTransactionsApi(queryParams);

            if (requestId !== latestRequestId) {
                return;
            }

            transactions.value = data.data;
            pagination.value = {
                current_page: data.current_page,
                last_page: data.last_page,
                per_page: data.per_page,
                total: data.total,
            };
        } catch (err) {
            if (requestId !== latestRequestId) {
                return;
            }

            const message =
                err.response?.data?.message ||
                err.userMessage ||
                'ไม่สามารถโหลดรายการย้อนหลังได้';
            error.value = message;

            if (err.response?.status !== 401) {
                useUiStore().toastError(message);
            }
        } finally {
            if (requestId === latestRequestId) {
                loading.value = false;
            }
        }
    };

    const createTransaction = async (payload) => {
        const groupId = useGroupStore().activeGroupId;
        const body =
            groupId != null && payload?.group_id === undefined
                ? { ...payload, group_id: groupId }
                : payload;
        const { data } = await createTransactionApi(body);
        return data;
    };

    const updateTransaction = async (id, payload) => {
        const { data } = await updateTransactionApi(id, payload);
        const index = transactions.value.findIndex((transaction) => transaction.id === id);
        if (index >= 0) {
            transactions.value[index] = data.transaction;
        }
        return data;
    };

    const deleteTransaction = async (id) => {
        await deleteTransactionApi(id);
        transactions.value = transactions.value.filter((transaction) => transaction.id !== id);
    };

    const resetState = () => {
        latestRequestId++;
        transactions.value = [];
        pagination.value = createDefaultPagination();
        error.value = null;
        loading.value = false;
    };

    return {
        transactions,
        pagination,
        loading,
        error,
        fetchTransactions,
        createTransaction,
        updateTransaction,
        deleteTransaction,
        resetState,
    };
});
