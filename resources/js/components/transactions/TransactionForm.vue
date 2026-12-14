<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { Calendar } from 'lucide-vue-next';
import { getTodayLocalISO, toDateInputValue } from '../../utils/date';
import BaseButton from '../ui/BaseButton.vue';

const props = defineProps({
    categories: {
        type: [Array, Object],
        required: true,
    },
    initialValue: {
        type: Object,
        default: null,
    },
    submitting: {
        type: Boolean,
        default: false,
    },
    errors: {
        type: Object,
        default: () => ({}),
    },
});

const emit = defineEmits(['submit', 'cancel', 'delete']);

const getYesterdayLocalISO = () => {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    return toDateInputValue(date);
};

const todayLocal = ref(getTodayLocalISO());
const yesterdayLocal = ref(getYesterdayLocalISO());
const showCustomDate = ref(false);
const localErrors = ref({});

const form = reactive({
    type: 'expense',
    category_id: '',
    amount: '',
    note: '',
    transaction_date: todayLocal.value,
});

const options = computed(() => {
    if (Array.isArray(props.categories)) {
        return props.categories.filter((category) => category.type === form.type);
    }
    return props.categories?.[form.type] ?? [];
});

const isTodaySelected = computed(
    () => !showCustomDate.value && form.transaction_date === todayLocal.value,
);

const isYesterdaySelected = computed(
    () => !showCustomDate.value && form.transaction_date === yesterdayLocal.value,
);

const isCustomDateActive = computed(
    () =>
        showCustomDate.value ||
        (form.transaction_date !== todayLocal.value &&
            form.transaction_date !== yesterdayLocal.value),
);

const fieldError = (field) => {
    const err = props.errors?.[field];
    if (Array.isArray(err)) {
        return err[0] || '';
    }
    return err || localErrors.value[field] || '';
};

const resetForm = () => {
    todayLocal.value = getTodayLocalISO();
    yesterdayLocal.value = getYesterdayLocalISO();
    showCustomDate.value = false;
    localErrors.value = {};
    form.type = 'expense';
    form.category_id = '';
    form.amount = '';
    form.note = '';
    form.transaction_date = todayLocal.value;
};

watch(
    () => props.initialValue,
    (val) => {
        todayLocal.value = getTodayLocalISO();
        yesterdayLocal.value = getYesterdayLocalISO();
        localErrors.value = {};

        if (val) {
            form.type = val.type ?? 'expense';
            form.category_id =
                val.category_id != null && val.category_id !== '' ? Number(val.category_id) : '';
            form.amount = val.amount != null ? String(val.amount) : '';
            form.transaction_date = toDateInputValue(val.transaction_date) || todayLocal.value;
            form.note = val.note ?? '';
            showCustomDate.value =
                form.transaction_date !== todayLocal.value &&
                form.transaction_date !== yesterdayLocal.value;
        } else {
            resetForm();
        }
    },
    { immediate: true },
);

watch(
    () => form.type,
    () => {
        localErrors.value = { ...localErrors.value, category_id: '' };
        if (form.category_id === '' || form.category_id === null) {
            return;
        }

        const validIds = options.value.map((category) => String(category.id));
        if (!validIds.includes(String(form.category_id))) {
            if (
                props.initialValue &&
                props.initialValue.type === form.type &&
                String(props.initialValue.category_id) === String(form.category_id) &&
                options.value.length === 0
            ) {
                return;
            }
            form.category_id = '';
        }
    },
);

const selectCategory = (id) => {
    if (props.submitting) {
        return;
    }
    form.category_id = id;
    localErrors.value = { ...localErrors.value, category_id: '' };
};

const selectQuickDate = (target) => {
    if (props.submitting) {
        return;
    }
    if (target === 'today') {
        showCustomDate.value = false;
        form.transaction_date = todayLocal.value;
    } else if (target === 'yesterday') {
        showCustomDate.value = false;
        form.transaction_date = yesterdayLocal.value;
    } else {
        showCustomDate.value = true;
    }
};

const submit = () => {
    if (props.submitting) {
        return;
    }

    const nextErrors = {};
    const amountNum = Number(form.amount);
    if (!Number.isFinite(amountNum) || amountNum < 0.01) {
        nextErrors.amount = 'กรุณาระบุจำนวนเงินให้ถูกต้อง';
    }
    if (!form.category_id) {
        nextErrors.category_id = 'กรุณาเลือกหมวดหมู่';
    }
    if (!form.transaction_date) {
        nextErrors.transaction_date = 'กรุณาเลือกวันที่';
    }

    if (Object.keys(nextErrors).length > 0) {
        localErrors.value = nextErrors;
        return;
    }

    localErrors.value = {};
    emit('submit', {
        type: form.type,
        category_id: Number(form.category_id),
        amount: amountNum,
        transaction_date: form.transaction_date,
        note: form.note?.trim() ? form.note.trim() : null,
    });
};

defineExpose({ resetForm });
</script>

<template>
    <form class="space-y-4" @submit.prevent="submit">
        <!-- 1. 2-Pill Type Toggle -->
        <div
            role="tablist"
            aria-label="ประเภทรายการ"
            class="grid grid-cols-2 gap-1.5 rounded-2xl border border-emerald-950/10 bg-paper p-1"
        >
            <button
                role="tab"
                type="button"
                :aria-selected="form.type === 'expense'"
                :disabled="submitting"
                class="min-h-[42px] rounded-xl text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                :class="
                    form.type === 'expense'
                        ? 'bg-expense text-white shadow-sm'
                        : 'text-muted hover:text-ink'
                "
                @click="form.type = 'expense'"
            >
                รายจ่าย
            </button>
            <button
                role="tab"
                type="button"
                :aria-selected="form.type === 'income'"
                :disabled="submitting"
                class="min-h-[42px] rounded-xl text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                :class="
                    form.type === 'income'
                        ? 'bg-income text-white shadow-sm'
                        : 'text-muted hover:text-ink'
                "
                @click="form.type = 'income'"
            >
                รายรับ
            </button>
        </div>

        <!-- 2. Hero Amount Input -->
        <div class="jt-card-subtle rounded-2xl px-4 py-3 text-center">
            <label for="tx-amount" class="block text-xs font-medium text-muted">จำนวนเงิน</label>
            <div class="mt-1 flex items-center justify-center gap-1.5">
                <span
                    class="jt-money text-2xl font-bold"
                    :class="form.type === 'income' ? 'text-income' : 'text-expense'"
                    aria-hidden="true"
                >
                    ฿
                </span>
                <input
                    id="tx-amount"
                    v-model="form.amount"
                    type="number"
                    inputmode="decimal"
                    min="0.01"
                    max="999999999.99"
                    step="0.01"
                    placeholder="0.00"
                    class="jt-money w-full max-w-[220px] bg-transparent text-center text-3xl font-bold text-ink placeholder:text-muted/40 focus:outline-none"
                    :class="{ 'text-danger': fieldError('amount') }"
                    :aria-invalid="Boolean(fieldError('amount'))"
                    :disabled="submitting"
                    required
                >
            </div>
            <p v-if="fieldError('amount')" class="jt-field-error text-center" role="alert">
                {{ fieldError('amount') }}
            </p>
        </div>

        <!-- 3. Visual Category Emoji Chip Grid -->
        <div>
            <p class="mb-2 text-sm font-medium text-ink">
                หมวดหมู่ <span class="text-danger">*</span>
            </p>
            <div
                v-if="options.length > 0"
                class="grid grid-cols-3 gap-2 sm:grid-cols-4"
                role="radiogroup"
                aria-label="เลือกหมวดหมู่"
            >
                <button
                    v-for="category in options"
                    :key="category.id"
                    type="button"
                    role="radio"
                    :aria-checked="String(form.category_id) === String(category.id)"
                    :disabled="submitting"
                    class="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                    :class="
                        String(form.category_id) === String(category.id)
                            ? 'border-moss bg-emerald-50 text-moss ring-1 ring-moss'
                            : 'border-emerald-950/10 bg-white text-ink hover:border-moss/40 hover:bg-emerald-50/40'
                    "
                    @click="selectCategory(category.id)"
                >
                    <span class="text-xl leading-none" aria-hidden="true">
                        {{ category.emoji || '🏷️' }}
                    </span>
                    <span class="line-clamp-1 w-full text-xs font-medium">
                        {{ category.name }}
                    </span>
                </button>
            </div>
            <p v-else class="rounded-xl bg-paper px-3 py-2.5 text-xs text-muted">
                กำลังโหลดหมวดหมู่...
            </p>
            <p v-if="fieldError('category_id')" class="jt-field-error" role="alert">
                {{ fieldError('category_id') }}
            </p>
        </div>

        <!-- 4. Quick Date Pills + Native Date Input -->
        <div>
            <label for="tx-date" class="mb-2 block text-sm font-medium text-ink">วันที่</label>
            <div class="grid grid-cols-3 gap-2">
                <button
                    type="button"
                    :disabled="submitting"
                    class="min-h-[40px] rounded-xl border text-xs font-semibold transition-all sm:text-sm"
                    :class="
                        isTodaySelected
                            ? 'border-moss bg-emerald-50 text-moss'
                            : 'border-emerald-950/10 bg-white text-muted hover:text-ink'
                    "
                    @click="selectQuickDate('today')"
                >
                    วันนี้
                </button>
                <button
                    type="button"
                    :disabled="submitting"
                    class="min-h-[40px] rounded-xl border text-xs font-semibold transition-all sm:text-sm"
                    :class="
                        isYesterdaySelected
                            ? 'border-moss bg-emerald-50 text-moss'
                            : 'border-emerald-950/10 bg-white text-muted hover:text-ink'
                    "
                    @click="selectQuickDate('yesterday')"
                >
                    เมื่อวาน
                </button>
                <button
                    type="button"
                    :disabled="submitting"
                    class="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-all sm:text-sm"
                    :class="
                        isCustomDateActive
                            ? 'border-moss bg-emerald-50 text-moss'
                            : 'border-emerald-950/10 bg-white text-muted hover:text-ink'
                    "
                    @click="selectQuickDate('custom')"
                >
                    <Calendar class="h-3.5 w-3.5" aria-hidden="true" />
                    <span>เลือกวัน</span>
                </button>
            </div>

            <div v-if="isCustomDateActive" class="mt-2">
                <input
                    id="tx-date"
                    v-model="form.transaction_date"
                    type="date"
                    :max="todayLocal"
                    class="jt-input"
                    :class="{ 'jt-input-error': fieldError('transaction_date') }"
                    :aria-invalid="Boolean(fieldError('transaction_date'))"
                    :disabled="submitting"
                    required
                >
            </div>
            <p v-if="fieldError('transaction_date')" class="jt-field-error" role="alert">
                {{ fieldError('transaction_date') }}
            </p>
        </div>

        <!-- 5. Single-line Note input -->
        <div>
            <label for="tx-note" class="mb-1.5 block text-sm font-medium text-ink">หมายเหตุ</label>
            <input
                id="tx-note"
                v-model="form.note"
                type="text"
                class="jt-input"
                :class="{ 'jt-input-error': fieldError('note') }"
                :aria-invalid="Boolean(fieldError('note'))"
                :disabled="submitting"
                maxlength="255"
                placeholder="เช่น กาแฟเย็น, ข้าวกลางวัน (ไม่บังคับ)"
            >
            <p v-if="fieldError('note')" class="jt-field-error" role="alert">
                {{ fieldError('note') }}
            </p>
        </div>

        <!-- 6. Action Footer -->
        <div class="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
            <BaseButton
                type="submit"
                size="lg"
                block
                :loading="submitting"
                :disabled="submitting"
            >
                {{ initialValue ? 'บันทึกการแก้ไข' : 'บันทึกรายการ' }}
            </BaseButton>

            <BaseButton
                v-if="Boolean(initialValue)"
                variant="danger"
                size="lg"
                block
                :disabled="submitting"
                @click="emit('delete', initialValue)"
            >
                ลบรายการ
            </BaseButton>
        </div>
    </form>
</template>
