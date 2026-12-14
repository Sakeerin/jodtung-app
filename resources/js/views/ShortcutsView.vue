<script setup>
import { onMounted, ref } from 'vue';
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
