<script setup>
import { onMounted, ref, watch } from 'vue';
import DonutChart from '../components/dashboard/DonutChart.vue';
import PeriodFilter from '../components/dashboard/PeriodFilter.vue';
import RecentTransactions from '../components/dashboard/RecentTransactions.vue';
import SummaryCards from '../components/dashboard/SummaryCards.vue';
import { useDashboardStore } from '../stores/dashboard';

const dashboardStore = useDashboardStore();
const period = ref(dashboardStore.period || 'summary_month');

const reload = (targetPeriod = period.value) => dashboardStore.fetchDashboard(targetPeriod);

watch(period, (newPeriod) => reload(newPeriod));
onMounted(() => reload(period.value));
</script>

<template>
    <section>
        <PeriodFilter v-model="period" />

        <div
            v-if="dashboardStore.loading && !dashboardStore.summary"
            role="status"
            class="jt-card mb-4 p-4 text-sm text-muted"
        >
            กำลังโหลดข้อมูล...
        </div>

        <div
            v-else-if="dashboardStore.error && !dashboardStore.summary"
            role="alert"
            class="jt-card mb-4 p-5"
        >
            <p class="text-base font-semibold text-expense">โหลดข้อมูลไม่สำเร็จ</p>
            <p class="mt-1 text-sm text-muted">{{ dashboardStore.error }}</p>
            <button
                type="button"
                class="jt-button jt-button-primary mt-3 text-sm"
                @click="reload(dashboardStore.period || period)"
            >
                ลองใหม่อีกครั้ง
            </button>
        </div>

        <template v-else-if="dashboardStore.summary && dashboardStore.chart">
            <div
                v-if="dashboardStore.error"
                role="alert"
                class="jt-card mb-4 flex flex-wrap items-center justify-between gap-2 border-red-200 bg-red-50 p-3 text-sm"
            >
                <span class="text-expense">โหลดข้อมูลไม่สำเร็จ: {{ dashboardStore.error }}</span>
                <button
                    type="button"
                    class="jt-button jt-button-outline text-xs"
                    @click="reload(dashboardStore.period || period)"
                >
                    ลองใหม่อีกครั้ง
                </button>
            </div>

            <div
                :class="{
                    'opacity-60 pointer-events-none transition-opacity': dashboardStore.loading,
                }"
            >
                <SummaryCards :summary="dashboardStore.summary" />
                <DonutChart :chart-data="dashboardStore.chart" />
                <RecentTransactions :transactions="dashboardStore.recent" />
            </div>
        </template>
    </section>
</template>
