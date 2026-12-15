import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { listGroupsApi } from '../api/group';

export const useGroupStore = defineStore('group', () => {
    const groups = ref([]);
    const activeGroupId = ref(null);
    const loading = ref(false);
    const loaded = ref(false);

    let inflightPromise = null;

    const activeGroup = computed(
        () => groups.value.find((group) => group.id === activeGroupId.value) ?? null,
    );

    const fetchGroups = async (force = false) => {
        if (loaded.value && !force) {
            return groups.value;
        }

        if (loading.value && inflightPromise) {
            return inflightPromise;
        }

        loading.value = true;
        inflightPromise = (async () => {
            try {
                const { data } = await listGroupsApi();
                const list = Array.isArray(data?.data)
                    ? data.data
                    : Array.isArray(data)
                      ? data
                      : [];
                groups.value = list;
                loaded.value = true;

                if (
                    activeGroupId.value !== null &&
                    !list.some((group) => group.id === activeGroupId.value)
                ) {
                    activeGroupId.value = null;
                }

                return groups.value;
            } finally {
                loading.value = false;
                inflightPromise = null;
            }
        })();

        return inflightPromise;
    };

    const setActiveGroup = (groupId) => {
        activeGroupId.value = groupId ?? null;
    };

    const resetState = () => {
        groups.value = [];
        activeGroupId.value = null;
        loading.value = false;
        loaded.value = false;
        inflightPromise = null;
    };

    return {
        groups,
        activeGroupId,
        loading,
        loaded,
        activeGroup,
        fetchGroups,
        setActiveGroup,
        resetState,
    };
});
