<script setup>
import { computed, onMounted, ref } from 'vue';
import { Sparkles } from 'lucide-vue-next';
import ShortcutForm from '../components/shortcuts/ShortcutForm.vue';
import ShortcutList from '../components/shortcuts/ShortcutList.vue';
import SkeletonBlock from '../components/ui/SkeletonBlock.vue';
import { useCategoryStore } from '../stores/category';
import { useShortcutStore } from '../stores/shortcut';
import { useUiStore } from '../stores/ui';

const categoryStore = useCategoryStore();
const shortcutStore = useShortcutStore();
const uiStore = useUiStore();

const formRef = ref(null);
const editingShortcut = ref(null);
const loading = ref(true);
const submitting = ref(false);
const addingPresetKeyword = ref('');
const formErrors = ref({});

const STARTER_PRESETS = [
    { keyword: 'กาแฟ', emoji: '☕', type: 'expense', matchTerms: ['กาแฟ', 'เครื่องดื่ม', 'อาหาร'] },
    { keyword: 'ข้าวเที่ยง', emoji: '🍱', type: 'expense', matchTerms: ['อาหาร', 'ข้าว', 'กิน'] },
    { keyword: 'เดินทาง', emoji: '🚕', type: 'expense', matchTerms: ['เดินทาง', 'รถ', 'ขนส่ง'] },
    { keyword: 'เงินเดือน', emoji: '💰', type: 'income', matchTerms: ['เงินเดือน', 'รายได้', 'รายรับ'] },
];

const existingKeywords = computed(
    () => new Set(shortcutStore.shortcuts.map((item) => String(item.keyword || '').trim().toLowerCase())),
);

const isPresetAdded = (keyword) => existingKeywords.value.has(keyword.trim().toLowerCase());

const findClosestCategory = (preset) => {
    const candidates = categoryStore.getByType(preset.type);
    if (!candidates.length) {
        return null;
    }

    for (const term of preset.matchTerms) {
        const matched = candidates.find((category) => category.name?.includes(term));
        if (matched) {
            return matched;
        }
    }

    return candidates[0];
};

const onAddPreset = async (preset) => {
    if (addingPresetKeyword.value || isPresetAdded(preset.keyword)) {
        return;
    }

    const matchedCategory = findClosestCategory(preset);
    if (!matchedCategory) {
        uiStore.toastError('ยังไม่มีหมวดหมู่สำหรับสร้างคำสั่งลัดนี้');
        return;
    }

    addingPresetKeyword.value = preset.keyword;
    try {
        await shortcutStore.createShortcut({
            keyword: preset.keyword,
            emoji: preset.emoji,
            type: preset.type,
            category_id: matchedCategory.id,
        });
        uiStore.toastSuccess(`เพิ่มคำสั่งลัด "${preset.keyword}" แล้ว`);
    } catch (error) {
        uiStore.toastError(
            error.response?.data?.error ||
                error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถเพิ่มคำสั่งลัดแนะนำได้',
        );
    } finally {
        addingPresetKeyword.value = '';
    }
};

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
        const [categoriesResult, shortcutsResult] = await Promise.allSettled([
            categoryStore.fetchCategories(),
            shortcutStore.fetchShortcuts(),
        ]);

        if (categoriesResult.status === 'rejected' || shortcutsResult.status === 'rejected') {
            uiStore.toastError('ไม่สามารถโหลดข้อมูลคำสั่งลัดได้ครบถ้วน กรุณาลองใหม่อีกครั้ง');
        }
    } finally {
        loading.value = false;
    }
};

const onStartEdit = (shortcut) => {
    formErrors.value = {};
    editingShortcut.value = shortcut;
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

const onCancelEdit = () => {
    formErrors.value = {};
    editingShortcut.value = null;
};

const onCreateOrUpdate = async (payload) => {
    if (submitting.value) {
        return;
    }

    submitting.value = true;
    formErrors.value = {};

    try {
        if (editingShortcut.value) {
            await shortcutStore.updateShortcut(editingShortcut.value.id, payload);
            uiStore.toastSuccess('แก้ไขคำสั่งลัดสำเร็จ');
            editingShortcut.value = null;
            return;
        }

        await shortcutStore.createShortcut(payload);
        uiStore.toastSuccess('เพิ่มคำสั่งลัดสำเร็จ');
        formRef.value?.resetForm();
    } catch (error) {
        if (error.response?.status === 422) {
            formErrors.value = extractFieldErrors(error);
        } else if (error.response?.status === 400 && error.response?.data?.error) {
            formErrors.value = { keyword: error.response.data.error };
        }

        uiStore.toastError(
            error.response?.data?.error ||
                error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถบันทึกคำสั่งลัดได้',
        );
    } finally {
        submitting.value = false;
    }
};

const onDelete = async (shortcut) => {
    const confirmed = await uiStore.confirm({
        title: 'ลบคำสั่งลัดนี้?',
        message: 'ต้องการลบคำสั่งลัดนี้ใช่หรือไม่?',
        confirmLabel: 'ลบคำสั่งลัด',
        tone: 'danger',
    });

    if (!confirmed) {
        return;
    }

    try {
        await shortcutStore.deleteShortcut(shortcut.id);

        if (editingShortcut.value?.id === shortcut.id) {
            editingShortcut.value = null;
            formErrors.value = {};
        }

        uiStore.toastSuccess('ลบคำสั่งลัดสำเร็จ');
    } catch (error) {
        uiStore.toastError(
            error.response?.data?.error ||
                error.response?.data?.message ||
                error.userMessage ||
                'ไม่สามารถลบคำสั่งลัดได้',
        );
    }
};

onMounted(fetchPageData);
</script>

<template>
    <section>
        <div
            v-if="loading && !shortcutStore.shortcuts.length"
            role="status"
            aria-live="polite"
            class="space-y-4"
        >
            <div class="jt-card space-y-3 p-4">
                <SkeletonBlock class="h-6 w-40" />
                <div class="jt-grid md:grid-cols-2">
                    <SkeletonBlock class="h-11 w-full" />
                    <SkeletonBlock class="h-11 w-full" />
                </div>
                <SkeletonBlock class="h-11 w-32" />
            </div>
            <div class="jt-card space-y-3 p-4">
                <SkeletonBlock class="h-6 w-36" />
                <SkeletonBlock v-for="n in 3" :key="n" class="h-20 w-full" />
            </div>
            <p class="sr-only">กำลังโหลดคำสั่งลัด...</p>
        </div>

        <template v-else>
            <div class="jt-card mb-4 p-4">
                <div class="mb-2.5 flex items-center gap-1.5">
                    <Sparkles class="h-4 w-4 text-moss" aria-hidden="true" />
                    <h2 class="text-sm font-semibold text-ink">คำสั่งลัดแนะนำ — กดเพิ่มได้ทันที</h2>
                </div>

                <div class="flex flex-wrap gap-2">
                    <button
                        v-for="preset in STARTER_PRESETS"
                        :key="preset.keyword"
                        type="button"
                        class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-default"
                        :class="
                            isPresetAdded(preset.keyword)
                                ? 'border-emerald-200 bg-leaf-soft/70 text-moss'
                                : 'border-emerald-200 bg-white text-ink hover:border-moss hover:bg-emerald-50/70'
                        "
                        :disabled="isPresetAdded(preset.keyword) || addingPresetKeyword === preset.keyword"
                        @click="onAddPreset(preset)"
                    >
                        <span aria-hidden="true">{{ preset.emoji }}</span>
                        <span>{{ preset.keyword }}</span>
                        <span v-if="isPresetAdded(preset.keyword)" class="font-semibold text-moss">
                            เพิ่มแล้ว ✓
                        </span>
                        <span v-else-if="addingPresetKeyword === preset.keyword" class="text-muted">
                            กำลังเพิ่ม...
                        </span>
                    </button>
                </div>
            </div>

            <ShortcutForm
                ref="formRef"
                :categories="categoryStore.categories"
                :initial-value="editingShortcut"
                :submitting="submitting"
                :errors="formErrors"
                @submit="onCreateOrUpdate"
                @cancel="onCancelEdit"
            />
            <ShortcutList
                :shortcuts="shortcutStore.shortcuts"
                :loading="loading || shortcutStore.loading"
                @edit="onStartEdit"
                @delete="onDelete"
            />
        </template>
    </section>
</template>
