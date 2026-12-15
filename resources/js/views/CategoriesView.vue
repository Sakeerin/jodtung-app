<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-vue-next';
import BaseButton from '../components/ui/BaseButton.vue';
import BottomSheet from '../components/ui/BottomSheet.vue';
import FormField from '../components/ui/FormField.vue';
import SkeletonBlock from '../components/ui/SkeletonBlock.vue';
import { useCategoryStore } from '../stores/category';
import { useUiStore } from '../stores/ui';

const EMOJI_PRESETS = ['🍜', '☕', '🛒', '🚕', '🏠', '💊', '🎮', '🎁', '💼', '💰', '📈', '✨'];

const categoryStore = useCategoryStore();
const uiStore = useUiStore();

const activeTab = ref('expense');
const loading = ref(true);
const sheetOpen = ref(false);
const submitting = ref(false);
const editingCategory = ref(null);
const formErrors = ref({});

const form = reactive({
    name: '',
    emoji: '🍜',
    type: 'expense',
});

const displayedCategories = computed(() => categoryStore.getByType(activeTab.value));
const defaultCategories = computed(() =>
    displayedCategories.value.filter((category) => Boolean(category.is_default)),
);
const customCategories = computed(() =>
    displayedCategories.value.filter((category) => !category.is_default),
);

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

const fetchPageData = async () => {
    loading.value = true;
    try {
        await categoryStore.fetchCategories();
    } catch {
        uiStore.toastError('ไม่สามารถโหลดหมวดหมู่ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
        loading.value = false;
    }
};

const openCreateSheet = () => {
    editingCategory.value = null;
    formErrors.value = {};
    form.name = '';
    form.emoji = activeTab.value === 'income' ? '💰' : '🍜';
    form.type = activeTab.value;
    sheetOpen.value = true;
};

const openEditSheet = (category) => {
    editingCategory.value = category;
    formErrors.value = {};
    form.name = category.name ?? '';
    form.emoji = category.emoji ?? '✨';
    form.type = category.type ?? activeTab.value;
    sheetOpen.value = true;
};

const closeSheet = () => {
    if (submitting.value) {
        return;
    }
    sheetOpen.value = false;
    editingCategory.value = null;
    formErrors.value = {};
};

const onSubmit = async () => {
    if (submitting.value) {
        return;
    }

    submitting.value = true;
    formErrors.value = {};

    const payload = {
        name: form.name.trim(),
        emoji: form.emoji.trim(),
        type: form.type,
    };

    try {
        if (editingCategory.value) {
            await categoryStore.updateCategory(editingCategory.value.id, payload);
            uiStore.toastSuccess('แก้ไขหมวดหมู่สำเร็จ');
        } else {
            await categoryStore.createCategory(payload);
            uiStore.toastSuccess('เพิ่มหมวดหมู่สำเร็จ');
        }

        activeTab.value = payload.type;
        sheetOpen.value = false;
        editingCategory.value = null;
    } catch (error) {
        if (error.response?.status === 422) {
            formErrors.value = extractFieldErrors(error);
        }

        uiStore.toastError(
            error.response?.data?.error ||
                error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถบันทึกหมวดหมู่ได้',
        );
    } finally {
        submitting.value = false;
    }
};

const onDelete = async (category) => {
    const confirmed = await uiStore.confirm({
        title: 'ลบหมวดหมู่?',
        message: `ต้องการลบหมวดหมู่ "${category.emoji ? `${category.emoji} ` : ''}${category.name}" ใช่หรือไม่?`,
        confirmLabel: 'ลบหมวดหมู่',
        tone: 'danger',
    });

    if (!confirmed) {
        return;
    }

    try {
        await categoryStore.deleteCategory(category.id);
        uiStore.toastSuccess('ลบหมวดหมู่สำเร็จ');
    } catch (error) {
        uiStore.toastError(
            error.response?.data?.error ||
                error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถลบหมวดหมู่ได้',
        );
    }
};

onMounted(fetchPageData);
</script>

<template>
    <section class="space-y-4">
        <div class="jt-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div
                role="tablist"
                aria-label="ประเภทหมวดหมู่"
                class="inline-flex rounded-xl border border-emerald-200 bg-[#f4faf4] p-1"
            >
                <button
                    type="button"
                    role="tab"
                    :aria-selected="activeTab === 'expense'"
                    class="cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition-colors"
                    :class="
                        activeTab === 'expense'
                            ? 'bg-moss text-white shadow-sm'
                            : 'text-muted hover:text-ink'
                    "
                    @click="activeTab = 'expense'"
                >
                    รายจ่าย
                </button>
                <button
                    type="button"
                    role="tab"
                    :aria-selected="activeTab === 'income'"
                    class="cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition-colors"
                    :class="
                        activeTab === 'income'
                            ? 'bg-moss text-white shadow-sm'
                            : 'text-muted hover:text-ink'
                    "
                    @click="activeTab = 'income'"
                >
                    รายรับ
                </button>
            </div>

            <BaseButton variant="primary" size="md" @click="openCreateSheet">
                <Plus class="h-4 w-4" aria-hidden="true" />
                <span>เพิ่มหมวดหมู่</span>
            </BaseButton>
        </div>

        <div
            v-if="loading && !categoryStore.categories.length"
            role="status"
            aria-live="polite"
            class="jt-card space-y-3 p-4"
        >
            <SkeletonBlock class="h-5 w-36" />
            <SkeletonBlock v-for="n in 4" :key="n" class="h-14 w-full" />
            <p class="sr-only">กำลังโหลดหมวดหมู่...</p>
        </div>

        <template v-else>
            <div class="jt-card space-y-3 p-4">
                <div class="flex items-center justify-between">
                    <h2 class="text-sm font-semibold text-ink">
                        หมวดหมู่ของคุณ ({{ customCategories.length }})
                    </h2>
                    <span class="text-xs text-muted">แก้ไขหรือลบได้</span>
                </div>

                <div
                    v-if="customCategories.length === 0"
                    class="rounded-2xl border border-dashed border-emerald-200 bg-[#f9fef9] px-4 py-6 text-center"
                >
                    <Tags class="mx-auto mb-2 h-6 w-6 text-moss/70" aria-hidden="true" />
                    <p class="text-sm font-medium text-ink">ยังไม่มีหมวดหมู่ที่สร้างเอง</p>
                    <p class="mt-1 text-xs text-muted">
                        กดปุ่ม "+ เพิ่มหมวดหมู่" เพื่อสร้างหมวดหมู่เฉพาะของคุณ
                    </p>
                </div>

                <ul v-else class="divide-y divide-ink/10">
                    <li
                        v-for="category in customCategories"
                        :key="category.id"
                        class="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                        <div class="flex min-w-0 items-center gap-3">
                            <span
                                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-leaf-soft/70 text-lg"
                                aria-hidden="true"
                            >
                                {{ category.emoji || '🏷️' }}
                            </span>
                            <span class="truncate text-sm font-medium text-ink">
                                {{ category.name }}
                            </span>
                        </div>

                        <div class="flex shrink-0 items-center gap-1.5">
                            <button
                                type="button"
                                class="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg border border-emerald-200 bg-white text-moss transition-colors hover:bg-emerald-50"
                                :aria-label="`แก้ไข ${category.name}`"
                                @click="openEditSheet(category)"
                            >
                                <Pencil class="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                class="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-white text-danger transition-colors hover:bg-red-50"
                                :aria-label="`ลบ ${category.name}`"
                                @click="onDelete(category)"
                            >
                                <Trash2 class="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                    </li>
                </ul>
            </div>

            <div class="jt-card space-y-3 p-4">
                <div class="flex items-center justify-between">
                    <h2 class="text-sm font-semibold text-ink">
                        หมวดหมู่ระบบ ({{ defaultCategories.length }})
                    </h2>
                    <span class="rounded-full bg-ink/5 px-2.5 py-0.5 text-[11px] font-medium text-muted">
                        ค่าเริ่มต้น
                    </span>
                </div>

                <ul class="divide-y divide-ink/10">
                    <li
                        v-for="category in defaultCategories"
                        :key="category.id"
                        class="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                        <div class="flex min-w-0 items-center gap-3">
                            <span
                                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3f7f3] text-lg"
                                aria-hidden="true"
                            >
                                {{ category.emoji || '🏷️' }}
                            </span>
                            <span class="truncate text-sm font-medium text-ink">
                                {{ category.name }}
                            </span>
                        </div>

                        <span class="shrink-0 rounded-full border border-ink/10 bg-[#f9faf9] px-2.5 py-0.5 text-[11px] font-medium text-muted">
                            ค่าเริ่มต้น
                        </span>
                    </li>
                </ul>
            </div>
        </template>

        <BottomSheet
            :open="sheetOpen"
            :title="editingCategory ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่'"
            @close="closeSheet"
        >
            <form class="space-y-4" @submit.prevent="onSubmit">
                <FormField label="ประเภท" for-id="category-type" :error="formErrors.type" required>
                    <select
                        id="category-type"
                        v-model="form.type"
                        class="jt-select"
                        :class="{ 'jt-input-error': formErrors.type }"
                        :disabled="submitting"
                        required
                    >
                        <option value="expense">รายจ่าย</option>
                        <option value="income">รายรับ</option>
                    </select>
                </FormField>

                <FormField
                    label="ไอคอน / Emoji"
                    for-id="category-emoji"
                    :error="formErrors.emoji"
                    required
                >
                    <div class="grid grid-cols-6 gap-2 pb-2">
                        <button
                            v-for="emoji in EMOJI_PRESETS"
                            :key="emoji"
                            type="button"
                            class="flex h-10 cursor-pointer items-center justify-center rounded-xl border text-lg transition"
                            :class="
                                form.emoji === emoji
                                    ? 'border-moss bg-leaf-soft ring-2 ring-moss/30'
                                    : 'border-emerald-200/80 bg-white hover:bg-emerald-50'
                            "
                            :aria-label="`เลือกอิโมจิ ${emoji}`"
                            @click="form.emoji = emoji"
                        >
                            {{ emoji }}
                        </button>
                    </div>
                    <input
                        id="category-emoji"
                        v-model="form.emoji"
                        class="jt-input"
                        :class="{ 'jt-input-error': formErrors.emoji }"
                        :disabled="submitting"
                        maxlength="10"
                        placeholder="หรือพิมพ์ Emoji เอง เช่น 🧋"
                        required
                    >
                </FormField>

                <FormField
                    label="ชื่อหมวดหมู่"
                    for-id="category-name"
                    :error="formErrors.name"
                    required
                >
                    <input
                        id="category-name"
                        v-model="form.name"
                        class="jt-input"
                        :class="{ 'jt-input-error': formErrors.name }"
                        :disabled="submitting"
                        maxlength="50"
                        placeholder="เช่น ชานมไข่มุก"
                        required
                    >
                </FormField>

                <div class="flex justify-end gap-2 pt-1">
                    <BaseButton
                        variant="ghost"
                        :disabled="submitting"
                        @click="closeSheet"
                    >
                        ยกเลิก
                    </BaseButton>
                    <BaseButton
                        type="submit"
                        variant="primary"
                        :loading="submitting"
                    >
                        {{ editingCategory ? 'บันทึกการแก้ไข' : 'บันทึกหมวดหมู่' }}
                    </BaseButton>
                </div>
            </form>
        </BottomSheet>
    </section>
</template>
