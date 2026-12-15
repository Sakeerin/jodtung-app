import { ref } from 'vue';
import { defineStore } from 'pinia';
import {
    createCategoryApi,
    deleteCategoryApi,
    listCategoriesApi,
    updateCategoryApi,
} from '../api/category';

const normalizeCategoriesPayload = (data) => {
    if (Array.isArray(data)) {
        return data;
    }
    if (Array.isArray(data?.data)) {
        return data.data;
    }
    const expense = Array.isArray(data?.expense) ? data.expense : [];
    const income = Array.isArray(data?.income) ? data.income : [];
    return [...expense, ...income];
};

export const useCategoryStore = defineStore('category', () => {
    const categories = ref([]);
    const loading = ref(false);
    const loaded = ref(false);

    let inflightPromise = null;

    const fetchCategories = async (force = false) => {
        if (loaded.value && !force) {
            return categories.value;
        }

        if (loading.value && inflightPromise) {
            return inflightPromise;
        }

        loading.value = true;
        inflightPromise = (async () => {
            try {
                const { data } = await listCategoriesApi();
                categories.value = normalizeCategoriesPayload(data);
                loaded.value = true;
                return categories.value;
            } finally {
                loading.value = false;
                inflightPromise = null;
            }
        })();

        return inflightPromise;
    };

    const createCategory = async (payload) => {
        const { data } = await createCategoryApi(payload);
        if (data?.category) {
            categories.value.push(data.category);
        }
        return data;
    };

    const updateCategory = async (id, payload) => {
        const { data } = await updateCategoryApi(id, payload);
        if (data?.category) {
            const index = categories.value.findIndex((category) => category.id === id);
            if (index >= 0) {
                categories.value[index] = data.category;
            }
        }
        return data;
    };

    const deleteCategory = async (id) => {
        await deleteCategoryApi(id);
        categories.value = categories.value.filter((category) => category.id !== id);
    };

    const getByType = (type) => categories.value.filter((category) => category.type === type);

    const resetState = () => {
        categories.value = [];
        loaded.value = false;
        loading.value = false;
        inflightPromise = null;
    };

    return {
        categories,
        loading,
        loaded,
        fetchCategories,
        createCategory,
        updateCategory,
        deleteCategory,
        getByType,
        resetState,
    };
});
