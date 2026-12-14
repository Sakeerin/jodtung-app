import { ref } from 'vue';
import { defineStore } from 'pinia';
import { listCategoriesApi } from '../api/category';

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
                categories.value = data.data ?? [];
                loaded.value = true;
                return categories.value;
            } finally {
                loading.value = false;
                inflightPromise = null;
            }
        })();

        return inflightPromise;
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
        getByType,
        resetState,
    };
});
