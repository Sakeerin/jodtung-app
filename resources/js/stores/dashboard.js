import { ref } from 'vue';
import { defineStore } from 'pinia';
import { getChartApi, getRecentApi, getSummaryApi } from '../api/dashboard';
import { useGroupStore } from './group';

export const useDashboardStore = defineStore('dashboard', () => {
    const period = ref('summary_month');
    const summary = ref(null);
    const chart = ref(null);
    const recent = ref([]);
    const loading = ref(false);
    const error = ref(null);

    let latestRequestId = 0;

    const fetchDashboard = async (nextPeriod = period.value) => {
        const activePeriod = nextPeriod || period.value || 'summary_month';
        period.value = activePeriod;

        const requestId = ++latestRequestId;
        loading.value = true;
        error.value = null;

        try {
            const groupId = useGroupStore().activeGroupId;
            const [{ data: summaryData }, { data: chartData }, { data: recentData }] =
                await Promise.all([
                    getSummaryApi(activePeriod, groupId),
                    getChartApi(activePeriod, groupId),
                    getRecentApi(10, groupId),
                ]);

            if (requestId !== latestRequestId) {
                return;
            }

            summary.value = summaryData;
            chart.value = chartData;
            recent.value = recentData;
        } catch (err) {
            if (requestId !== latestRequestId) {
                return;
            }

            error.value =
                err.response?.data?.message ||
                err.userMessage ||
                'ไม่สามารถโหลดข้อมูลภาพรวมได้';
        } finally {
            if (requestId === latestRequestId) {
                loading.value = false;
            }
        }
    };

    const resetState = () => {
        latestRequestId++;
        period.value = 'summary_month';
        summary.value = null;
        chart.value = null;
        recent.value = [];
        error.value = null;
        loading.value = false;
    };

    return {
        period,
        summary,
        chart,
        recent,
        loading,
        error,
        fetchDashboard,
        resetState,
    };
});
