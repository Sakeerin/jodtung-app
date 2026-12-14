<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { getTodayLocalISO, toDateInputValue } from '../../utils/date';

const props = defineProps({
    categories: {
        type: Object,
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

const emit = defineEmits(['submit', 'cancel']);

const todayLocal = ref(getTodayLocalISO());

const form = reactive({
    type: 'expense',
    category_id: '',
    amount: '',
    note: '',
    transaction_date: todayLocal.value,
});

const options = computed(() => props.categories?.[form.type] ?? []);

const fieldError = (field) => {
    const err = props.errors?.[field];
    if (Array.isArray(err)) {
        return err[0] || '';
    }
    return err || '';
};

const resetForm = () => {
    todayLocal.value = getTodayLocalISO();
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

        if (val) {
            form.type = val.type ?? 'expense';
            form.category_id = val.category_id != null && val.category_id !== '' ? Number(val.category_id) : '';
            form.amount = val.amount != null ? String(val.amount) : '';
            form.transaction_date = toDateInputValue(val.transaction_date) || todayLocal.value;
            form.note = val.note ?? '';
        } else {
            resetForm();
        }
    },
    { immediate: true },
);

watch(
    () => form.type,
    () => {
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

const submit = () => {
    if (props.submitting) {
        return;
    }

    emit('submit', {
        type: form.type,
        category_id: Number(form.category_id),
        amount: Number(form.amount),
        transaction_date: form.transaction_date,
        note: form.note?.trim() ? form.note.trim() : null,
    });
};

defineExpose({ resetForm });
</script>

<template>
    <form class="jt-card mb-4 space-y-3 p-4" @submit.prevent="submit">
        <h3 class="text-lg font-semibold">{{ initialValue ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่' }}</h3>

        <div class="jt-grid md:grid-cols-2">
            <div>
                <label for="tx-type" class="mb-1 block text-sm font-medium">ประเภท</label>
                <select
                    id="tx-type"
                    v-model="form.type"
                    class="jt-select"
                    :class="{ 'jt-input-error': fieldError('type') }"
                    :aria-invalid="Boolean(fieldError('type'))"
                    :disabled="submitting"
                    required
                >
                    <option value="expense">รายจ่าย</option>
                    <option value="income">รายรับ</option>
                </select>
                <p v-if="fieldError('type')" class="jt-field-error">{{ fieldError('type') }}</p>
            </div>

            <div>
                <label for="tx-category" class="mb-1 block text-sm font-medium">หมวดหมู่</label>
                <select
                    id="tx-category"
                    v-model="form.category_id"
                    class="jt-select"
                    :class="{ 'jt-input-error': fieldError('category_id') }"
                    :aria-invalid="Boolean(fieldError('category_id'))"
                    :disabled="submitting"
                    required
                >
                    <option value="" disabled>เลือกหมวดหมู่</option>
                    <option v-for="category in options" :key="category.id" :value="category.id">
                        {{ category.emoji }} {{ category.name }}
                    </option>
                </select>
                <p v-if="fieldError('category_id')" class="jt-field-error">{{ fieldError('category_id') }}</p>
            </div>
        </div>

        <div class="jt-grid md:grid-cols-2">
            <div>
                <label for="tx-amount" class="mb-1 block text-sm font-medium">จำนวนเงิน (บาท)</label>
                <input
                    id="tx-amount"
                    v-model="form.amount"
                    type="number"
                    inputmode="decimal"
                    min="0.01"
                    max="999999999.99"
                    step="0.01"
                    placeholder="0.00"
                    class="jt-input jt-money"
                    :class="{ 'jt-input-error': fieldError('amount') }"
                    :aria-invalid="Boolean(fieldError('amount'))"
                    :disabled="submitting"
                    required
                >
                <p v-if="fieldError('amount')" class="jt-field-error">{{ fieldError('amount') }}</p>
            </div>

            <div>
                <label for="tx-date" class="mb-1 block text-sm font-medium">วันที่</label>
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
                <p v-if="fieldError('transaction_date')" class="jt-field-error">
                    {{ fieldError('transaction_date') }}
                </p>
            </div>
        </div>

        <div>
            <label for="tx-note" class="mb-1 block text-sm font-medium">หมายเหตุ</label>
            <textarea
                id="tx-note"
                v-model="form.note"
                class="jt-textarea"
                :class="{ 'jt-input-error': fieldError('note') }"
                :aria-invalid="Boolean(fieldError('note'))"
                :disabled="submitting"
                rows="2"
                maxlength="255"
                placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)"
            />
            <p v-if="fieldError('note')" class="jt-field-error">{{ fieldError('note') }}</p>
        </div>

        <div class="flex flex-wrap gap-2">
            <button class="jt-button jt-button-primary" type="submit" :disabled="submitting">
                {{ submitting ? 'กำลังบันทึก...' : initialValue ? 'บันทึกการแก้ไข' : 'บันทึก' }}
            </button>
            <button
                v-if="Boolean(initialValue)"
                class="jt-button jt-button-outline"
                type="button"
                :disabled="submitting"
                @click="emit('cancel')"
            >
                ยกเลิก
            </button>
        </div>
    </form>
</template>
