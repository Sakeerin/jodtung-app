<script setup>
import { computed, reactive, watch } from 'vue';
import { MessageCircle } from 'lucide-vue-next';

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

const emit = defineEmits(['submit', 'cancel']);

const form = reactive({
    keyword: '',
    emoji: '',
    type: 'expense',
    category_id: '',
});

const categoryOptions = computed(() => {
    if (Array.isArray(props.categories)) {
        return props.categories.filter((category) => category.type === form.type);
    }
    return props.categories?.[form.type] ?? [];
});

const selectedCategory = computed(() =>
    categoryOptions.value.find((category) => String(category.id) === String(form.category_id)) ?? null,
);

const selectedCategoryLabel = computed(() => {
    if (!selectedCategory.value) {
        return 'ยังไม่เลือกหมวดหมู่';
    }
    return `${selectedCategory.value.emoji ? `${selectedCategory.value.emoji} ` : ''}${selectedCategory.value.name}`;
});

const fieldError = (field) => {
    const err = props.errors?.[field];
    if (Array.isArray(err)) {
        return err[0] || '';
    }
    return err || '';
};

const resetForm = () => {
    form.keyword = '';
    form.emoji = '';
    form.type = 'expense';
    form.category_id = '';
};

watch(
    () => props.initialValue,
    (val) => {
        if (val) {
            form.keyword = val.keyword ?? '';
            form.emoji = val.emoji ?? '';
            form.type = val.type ?? 'expense';
            form.category_id = val.category_id != null && val.category_id !== '' ? Number(val.category_id) : '';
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

        const validIds = categoryOptions.value.map((category) => String(category.id));
        if (!validIds.includes(String(form.category_id))) {
            if (
                props.initialValue &&
                props.initialValue.type === form.type &&
                String(props.initialValue.category_id) === String(form.category_id) &&
                categoryOptions.value.length === 0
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
        keyword: form.keyword.trim(),
        emoji: form.emoji.trim(),
        type: form.type,
        category_id: Number(form.category_id),
    });
};

defineExpose({ resetForm });
</script>

<template>
    <form class="jt-card mb-4 space-y-3 p-4" @submit.prevent="submit">
        <div>
            <h3 class="text-lg font-semibold">{{ initialValue ? 'แก้ไขคำสั่งลัด' : 'เพิ่มคำสั่งลัด' }}</h3>
            <p class="mt-0.5 text-xs text-muted">
                ตั้งคำย่อไว้พิมพ์จดในแชท LINE เช่น พิมพ์ "{{ form.keyword.trim() || 'กาแฟ' }} <span class="jt-money">55</span>"
            </p>
        </div>

        <div class="jt-grid md:grid-cols-2">
            <div>
                <label for="shortcut-keyword" class="mb-1 block text-sm font-medium">คำสั่งลัด</label>
                <input
                    id="shortcut-keyword"
                    v-model="form.keyword"
                    class="jt-input"
                    :class="{ 'jt-input-error': fieldError('keyword') }"
                    :aria-invalid="Boolean(fieldError('keyword'))"
                    :disabled="submitting"
                    maxlength="50"
                    placeholder="เช่น กาแฟ"
                    required
                >
                <p v-if="fieldError('keyword')" class="jt-field-error">{{ fieldError('keyword') }}</p>
            </div>

            <div>
                <label for="shortcut-emoji" class="mb-1 block text-sm font-medium">Emoji (ไม่บังคับ)</label>
                <input
                    id="shortcut-emoji"
                    v-model="form.emoji"
                    class="jt-input"
                    :class="{ 'jt-input-error': fieldError('emoji') }"
                    :aria-invalid="Boolean(fieldError('emoji'))"
                    :disabled="submitting"
                    maxlength="10"
                    placeholder="เช่น ☕"
                >
                <p v-if="fieldError('emoji')" class="jt-field-error">{{ fieldError('emoji') }}</p>
            </div>
        </div>

        <div class="jt-grid md:grid-cols-2">
            <div>
                <label for="shortcut-type" class="mb-1 block text-sm font-medium">ประเภทรายการ</label>
                <select
                    id="shortcut-type"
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
                <label for="shortcut-category" class="mb-1 block text-sm font-medium">หมวดหมู่</label>
                <select
                    id="shortcut-category"
                    v-model="form.category_id"
                    class="jt-select"
                    :class="{ 'jt-input-error': fieldError('category_id') }"
                    :aria-invalid="Boolean(fieldError('category_id'))"
                    :disabled="submitting"
                    required
                >
                    <option value="" disabled>เลือกหมวดหมู่</option>
                    <option v-for="category in categoryOptions" :key="category.id" :value="category.id">
                        {{ category.emoji }} {{ category.name }}
                    </option>
                </select>
                <p v-if="fieldError('category_id')" class="jt-field-error">{{ fieldError('category_id') }}</p>
            </div>
        </div>

        <div class="rounded-2xl border border-[#c7dcce] bg-[#eef5f0] p-3.5" aria-label="ตัวอย่างแชท LINE">
            <div class="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-moss">
                <MessageCircle class="h-3.5 w-3.5" aria-hidden="true" />
                <span>ตัวอย่างแชท LINE</span>
            </div>

            <div class="space-y-2">
                <div class="flex justify-end">
                    <div class="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#8de055] px-3 py-1.5 text-sm font-medium text-[#173317] shadow-xs">
                        {{ form.keyword.trim() || 'กาแฟ' }} 65
                    </div>
                </div>

                <div class="flex justify-start">
                    <div class="max-w-[90%] rounded-2xl rounded-tl-sm border border-emerald-100 bg-white px-3 py-2 text-xs text-ink shadow-xs">
                        บันทึก{{ form.type === 'income' ? 'รายรับ' : 'รายจ่าย' }} ฿65.00 • หมวด {{ selectedCategoryLabel }}
                    </div>
                </div>
            </div>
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
