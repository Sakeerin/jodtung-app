<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { Plus, ReceiptText, Search, X } from 'lucide-vue-next';
import PeriodFilter from '../components/dashboard/PeriodFilter.vue';
import TransactionItem from '../components/transactions/TransactionItem.vue';
import BaseButton from '../components/ui/BaseButton.vue';
import EmptyState from '../components/ui/EmptyState.vue';
import SkeletonBlock from '../components/ui/SkeletonBlock.vue';
import { useCurrency } from '../composables/useCurrency';
import { useCategoryStore } from '../stores/category';
import { useTransactionStore } from '../stores/transaction';
import { useUiStore } from '../stores/ui';
import { formatThaiDate, getTodayLocalISO, toDateInputValue } from '../utils/date';

const transactionStore = useTransactionStore();
const categoryStore = useCategoryStore();
const uiStore = useUiStore();
const { formatCurrency, formatSignedCurrency } = useCurrency();

const period = ref('summary_month');
const typeFilter = ref('all');
const categoryFilter = ref('');
const searchQuery = ref('');

const todayISO = getTodayLocalISO();
const yesterdayISO = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return toDateInputValue(d);
})();

const allCategories = computed(() => {
    if (Array.isArray(categoryStore.categories)) {
        return categoryStore.categories;
    }
    const expense = categoryStore.categories?.expense ?? [];
    const income = categoryStore.categories?.income ?? [];
    return [...expense, ...income];
});

const categoryOptions = computed(() => {
    if (typeFilter.value === 'all') {
        return allCategories.value;
    }
    if (typeof categoryStore.getByType === 'function' && Array.isArray(categoryStore.categories)) {
        return categoryStore.getByType(typeFilter.value);
    }
    return allCategories.value.filter((category) => category.type === typeFilter.value);
});

watch(typeFilter, () => {
    if (!categoryFilter.value) {
        return;
    }
    const stillValid = categoryOptions.value.some(
        (category) => String(category.id) === String(categoryFilter.value),
    );
    if (!stillValid) {
        categoryFilter.value = '';
    }
});

const hasActiveLocalFilters = computed(
    () =>
        typeFilter.value !== 'all' ||
        categoryFilter.value !== '' ||
        searchQuery.value.trim() !== '',
);

const filteredTransactions = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();

    return transactionStore.transactions.filter((tx) => {
        if (typeFilter.value !== 'all' && tx.type !== typeFilter.value) {
            return false;
        }
        if (categoryFilter.value && String(tx.category_id) !== String(categoryFilter.value)) {
            return false;
        }
        if (query) {
            const noteMatch = (tx.note || '').toLowerCase().includes(query);
            const categoryMatch = (tx.category?.name || '').toLowerCase().includes(query);
            if (!noteMatch && !categoryMatch) {
                return false;
            }
        }
        return true;
    });
});

const formatGroupDateLabel = (dateKey) => {
    if (!dateKey) {
        return 'ไม่ระบุวันที่';
    }
    const fullThai = formatThaiDate(dateKey);
    const shortThai = fullThai.replace(/\s+\d{4}$/, '');
    if (dateKey === todayISO) {
        return `วันนี้ · ${shortThai}`;
    }
    if (dateKey === yesterdayISO) {
        return `เมื่อวาน · ${shortThai}`;
    }
    return fullThai;
};

const groupedTransactions = computed(() => {
    const groups = new Map();

    for (const tx of filteredTransactions.value) {
        const key = toDateInputValue(tx.transaction_date) || 'unknown';
        if (!groups.has(key)) {
            groups.set(key, {
                dateKey: key,
                label: key === 'unknown' ? 'ไม่ระบุวันที่' : formatGroupDateLabel(key),
                items: [],
                net: 0,
            });
        }
        const group = groups.get(key);
        group.items.push(tx);
        const amount = Number(tx.amount) || 0;
        group.net += tx.type === 'income' ? amount : -amount;
    }

    return Array.from(groups.values());
});

const formatDailyNet = (net) => {
    if (net === 0) {
        return formatCurrency(0);
    }
    return formatSignedCurrency(Math.abs(net), net > 0 ? 'income' : 'expense');
};

const fetchPageData = async (page = 1, shouldScrollTop = false) => {
    await transactionStore.fetchTransactions({ period: period.value, page });
    if (shouldScrollTop) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

const handlePeriodChange = () => {
    fetchPageData(1);
};

const resetFilters = () => {
    typeFilter.value = 'all';
    categoryFilter.value = '';
    searchQuery.value = '';
};

onMounted(async () => {
    await Promise.allSettled([categoryStore.fetchCategories(), fetchPageData(1)]);
});
</script>

<template>
    <section class="space-y-4">
        <!-- Header Bar -->
        <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
                <h1 class="text-lg font-bold text-ink sm:text-xl">ประวัติรายการ</h1>
                <span
                    class="jt-money rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-xs font-semibold text-moss"
                >
                    {{ transactionStore.pagination.total }} รายการ
                </span>
            </div>

            <BaseButton size="sm" @click="uiStore.openQuickAdd()">
                <Plus class="h-4 w-4" aria-hidden="true" />
                <span>จดรายการ</span>
            </BaseButton>
        </div>

        <!-- Unified Discovery & Filter Bar -->
        <div>
            <PeriodFilter v-model="period" @update:model-value="handlePeriodChange" />

            <div class="jt-card space-y-2.5 p-3">
                <div class="flex flex-wrap items-center gap-2">
                    <div
                        role="tablist"
                        aria-label="กรองประเภทรายการ"
                        class="inline-flex rounded-xl border border-emerald-950/10 bg-paper p-0.5"
                    >
                        <button
                            v-for="tab in [
                                { label: 'ทั้งหมด', value: 'all' },
                                { label: 'รายจ่าย', value: 'expense' },
                                { label: 'รายรับ', value: 'income' },
                            ]"
                            :key="tab.value"
                            role="tab"
                            type="button"
                            :aria-selected="typeFilter === tab.value"
                            class="min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-all sm:px-3"
                            :class="
                                typeFilter === tab.value
                                    ? 'bg-moss text-white shadow-xs'
                                    : 'text-muted hover:text-ink'
                            "
                            @click="typeFilter = tab.value"
                        >
                            {{ tab.label }}
                        </button>
                    </div>

                    <select
                        v-model="categoryFilter"
                        aria-label="กรองหมวดหมู่"
                        class="jt-select min-h-[38px] flex-1 py-1.5 text-xs sm:max-w-[210px] sm:text-sm"
                    >
                        <option value="">ทุกหมวดหมู่</option>
                        <option
                            v-for="category in categoryOptions"
                            :key="category.id"
                            :value="category.id"
                        >
                            {{ category.emoji }} {{ category.name }}
                        </option>
                    </select>
                </div>

                <div class="relative">
                    <Search
                        class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                    />
                    <input
                        v-model="searchQuery"
                        type="search"
                        aria-label="ค้นหารายการ"
                        placeholder="ค้นหาหมายเหตุ หรือชื่อหมวดหมู่..."
                        class="jt-input min-h-[40px] py-1.5 pr-9 pl-9 text-sm"
                    >
                    <button
                        v-if="searchQuery"
                        type="button"
                        aria-label="ล้างคำค้นหา"
                        class="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-emerald-50 hover:text-ink"
                        @click="searchQuery = ''"
                    >
                        <X class="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>

        <!-- Loading State -->
        <div v-if="transactionStore.loading" role="status" class="space-y-2.5">
            <SkeletonBlock v-for="n in 5" :key="n" height="4.25rem" rounded="1rem" />
            <p class="sr-only">กำลังโหลดรายการ...</p>
        </div>

        <!-- Error State -->
        <div
            v-else-if="transactionStore.error && !transactionStore.transactions.length"
            role="alert"
            class="jt-card p-5 text-sm"
        >
            <p class="font-semibold text-expense">โหลดรายการไม่สำเร็จ</p>
            <p class="mt-1 text-muted">{{ transactionStore.error }}</p>
            <BaseButton
                class="mt-3"
                variant="secondary"
                size="sm"
                @click="fetchPageData(transactionStore.pagination.current_page || 1)"
            >
                ลองใหม่อีกครั้ง
            </BaseButton>
        </div>

        <!-- Date-Grouped Transaction List -->
        <div v-else-if="groupedTransactions.length" class="space-y-4">
            <div v-for="group in groupedTransactions" :key="group.dateKey">
                <div
                    class="sticky top-[57px] z-10 mb-1.5 flex items-center justify-between gap-2 rounded-lg bg-paper/90 px-2 py-1 text-xs font-semibold backdrop-blur-xs"
                >
                    <span class="text-muted">{{ group.label }}</span>
                    <span
                        class="jt-money"
                        :class="
                            group.net > 0
                                ? 'text-income'
                                : group.net < 0
                                  ? 'text-expense'
                                  : 'text-muted'
                        "
                    >
                        {{ formatDailyNet(group.net) }}
                    </span>
                </div>

                <div class="jt-card divide-y divide-emerald-950/10 overflow-hidden">
                    <TransactionItem
                        v-for="transaction in group.items"
                        :key="transaction.id"
                        :transaction="transaction"
                        @edit="uiStore.openQuickAdd(transaction)"
                    />
                </div>
            </div>
        </div>

        <!-- Empty State -->
        <EmptyState
            v-else
            :title="
                hasActiveLocalFilters && transactionStore.transactions.length
                    ? 'ไม่พบรายการที่ตรงกับตัวกรอง'
                    : 'ยังไม่มีรายการในช่วงเวลานี้'
            "
            :description="
                hasActiveLocalFilters && transactionStore.transactions.length
                    ? 'ลองเปลี่ยนคำค้นหา ประเภท หรือหมวดหมู่ที่เลือก'
                    : 'เริ่มจดรายรับ-รายจ่ายได้เลย ทั้งบนเว็บและผ่านแชท LINE'
            "
            :action-label="
                hasActiveLocalFilters && transactionStore.transactions.length
                    ? 'ล้างตัวกรอง'
                    : '+ จดรายการแรกเลย'
            "
            @action="
                hasActiveLocalFilters && transactionStore.transactions.length
                    ? resetFilters()
                    : uiStore.openQuickAdd()
            "
        >
            <template #icon>
                <ReceiptText class="h-7 w-7 text-moss/60" aria-hidden="true" />
            </template>
        </EmptyState>

        <!-- Pagination -->
        <div
            v-if="transactionStore.pagination.last_page > 1"
            class="flex items-center justify-between gap-2 pt-1"
        >
            <BaseButton
                variant="secondary"
                size="sm"
                :disabled="transactionStore.loading || transactionStore.pagination.current_page <= 1"
                @click="fetchPageData(transactionStore.pagination.current_page - 1, true)"
            >
                ก่อนหน้า
            </BaseButton>

            <p class="jt-money text-sm text-muted">
                หน้า {{ transactionStore.pagination.current_page }} /
                {{ transactionStore.pagination.last_page }}
            </p>

            <BaseButton
                variant="secondary"
                size="sm"
                :disabled="
                    transactionStore.loading ||
                    transactionStore.pagination.current_page >=
                        transactionStore.pagination.last_page
                "
                @click="fetchPageData(transactionStore.pagination.current_page + 1, true)"
            >
                ถัดไป
            </BaseButton>
        </div>
    </section>
</template>
