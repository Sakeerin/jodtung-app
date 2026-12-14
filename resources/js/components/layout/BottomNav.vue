<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { LayoutDashboard, Link2, Plus, ReceiptText, Zap } from 'lucide-vue-next';
import { useAuthStore } from '../../stores/auth';
import { useUiStore } from '../../stores/ui';

const route = useRoute();
const authStore = useAuthStore();
const uiStore = useUiStore();

const isLineConnected = computed(() => Boolean(authStore.user?.has_line_connection));

const leftItems = [
    { label: 'ภาพรวม', icon: LayoutDashboard, to: '/dashboard' },
    { label: 'ประวัติ', icon: ReceiptText, to: '/history' },
];

const rightItems = [
    { label: 'คำสั่งลัด', icon: Zap, to: '/shortcuts' },
    { label: 'LINE', icon: Link2, to: '/line-connection', showLineDot: true },
];
</script>

<template>
    <nav
        aria-label="เมนูหลัก"
        class="fixed inset-x-0 bottom-0 z-35 border-t border-emerald-200/80 bg-white/95 backdrop-blur-md md:hidden"
        style="padding-bottom: max(0.375rem, env(safe-area-inset-bottom, 0px))"
    >
        <div class="mx-auto grid max-w-lg grid-cols-5 items-end gap-1 px-2 pt-1.5">
            <router-link
                v-for="item in leftItems"
                :key="item.to"
                :to="item.to"
                :aria-current="route.path === item.to ? 'page' : undefined"
                class="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                :class="
                    route.path === item.to
                        ? 'bg-leaf-soft font-semibold text-moss'
                        : 'text-muted hover:text-ink'
                "
            >
                <component :is="item.icon" class="h-5 w-5 shrink-0" aria-hidden="true" />
                <span class="max-w-full truncate">{{ item.label }}</span>
            </router-link>

            <!-- Center Prominent Quick-Add Button -->
            <div class="flex flex-col items-center justify-end pb-0.5">
                <button
                    type="button"
                    aria-label="จดรายการใหม่"
                    class="flex min-h-[48px] flex-col items-center justify-center gap-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                    @click="uiStore.openQuickAdd()"
                >
                    <span
                        class="-mt-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-leaf to-moss text-white shadow-lg ring-4 ring-white/95 transition-transform active:scale-95"
                    >
                        <Plus class="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span class="text-[11px] font-semibold text-moss">จดรายการ</span>
                </button>
            </div>

            <router-link
                v-for="item in rightItems"
                :key="item.to"
                :to="item.to"
                :aria-current="route.path === item.to ? 'page' : undefined"
                class="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                :class="
                    route.path === item.to
                        ? 'bg-leaf-soft font-semibold text-moss'
                        : 'text-muted hover:text-ink'
                "
            >
                <span class="relative inline-flex">
                    <component :is="item.icon" class="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span
                        v-if="item.showLineDot && isLineConnected"
                        class="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-line ring-2 ring-white"
                        aria-hidden="true"
                    />
                </span>
                <span class="max-w-full truncate">{{ item.label }}</span>
            </router-link>
        </div>
    </nav>
</template>
