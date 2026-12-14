<script setup>
import { defineAsyncComponent, onMounted, ref, watch } from 'vue';
import PeriodFilter from '../components/dashboard/PeriodFilter.vue';
import RecentTransactions from '../components/dashboard/RecentTransactions.vue';
import SummaryCards from '../components/dashboard/SummaryCards.vue';
import BaseButton from '../components/ui/BaseButton.vue';
import SkeletonBlock from '../components/ui/SkeletonBlock.vue';
import { useDashboardStore } from '../stores/dashboard';

const DonutChart = defineAsyncComponent(() => import('../components/dashboard/DonutChart.vue'));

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
            class="space-y-4"
        >
            <SkeletonBlock height="9.5rem" rounded="1rem" />

            <div class="grid grid-cols-2 gap-3">
                <SkeletonBlock height="5.5rem" rounded="1rem" />
                <SkeletonBlock height="5.5rem" rounded="1rem" />
            </div>

            <div class="jt-card space-y-4 p-4 sm:p-5">
                <div class="flex items-center justify-between">
                    <SkeletonBlock width="8rem" height="1.25rem" />
                    <SkeletonBlock width="7rem" height="2rem" rounded="0.75rem" />
                </div>
                <div class="flex justify-center py-2">
                    <SkeletonBlock width="12.5rem" height="12.5rem" rounded="9999px" />
                </div>
                <div class="space-y-2.5 pt-2">
                    <SkeletonBlock height="2rem" />
                    <SkeletonBlock height="2rem" />
                </div>
            </div>

            <div class="jt-card space-y-3 p-4 sm:p-5">
                <div class="flex items-center justify-between">
                    <SkeletonBlock width="7rem" height="1.25rem" />
                    <SkeletonBlock width="4.5rem" height="1rem" />
                </div>
                <SkeletonBlock v-for="n in 3" :key="n" height="3.5rem" />
            </div>
            <p class="sr-only">กำลังโหลดข้อมูล...</p>
        </div>

        <div
            v-else-if="dashboardStore.error && !dashboardStore.summary"
            role="alert"
            class="jt-card mb-4 p-5"
        >
            <p class="text-base font-semibold text-expense">โหลดข้อมูลไม่สำเร็จ</p>
            <p class="mt-1 text-sm text-muted">{{ dashboardStore.error }}</p>
            <BaseButton
                class="mt-3"
                size="sm"
                @click="reload(dashboardStore.period || period)"
            >
                ลองใหม่อีกครั้ง
            </BaseButton>
        </div>

        <template v-else-if="dashboardStore.summary && dashboardStore.chart">
            <div
                v-if="dashboardStore.error"
                role="alert"
                class="jt-card mb-4 flex flex-wrap items-center justify-between gap-2 border-red-200 bg-red-50 p-3 text-sm"
            >
                <span class="text-expense">โหลดข้อมูลไม่สำเร็จ: {{ dashboardStore.error }}</span>
                <BaseButton
                    variant="secondary"
                    size="sm"
                    @click="reload(dashboardStore.period || period)"
                >
                    ลองใหม่อีกครั้ง
                </BaseButton>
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
