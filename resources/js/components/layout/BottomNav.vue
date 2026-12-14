<script setup>
import { useRoute } from 'vue-router';

const route = useRoute();

const items = [
    { label: 'ภาพรวม', icon: '🏠', to: '/dashboard' },
    { label: 'คำสั่งลัด', icon: '⚡', to: '/shortcuts' },
    { label: 'เชื่อมต่อ LINE', icon: '🔗', to: '/line-connection' },
    { label: 'ประวัติ', icon: '🕐', to: '/history' },
];
</script>

<template>
    <nav
        aria-label="เมนูหลัก"
        class="fixed inset-x-0 bottom-0 z-20 border-t border-emerald-200/80 bg-white/95 backdrop-blur"
        style="padding-bottom: max(0.375rem, env(safe-area-inset-bottom, 0px))"
    >
        <div class="mx-auto grid max-w-5xl grid-cols-4 gap-1 px-2 pt-1.5">
            <router-link
                v-for="item in items"
                :key="item.to"
                :to="item.to"
                :aria-current="route.path === item.to ? 'page' : undefined"
                class="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                :class="
                    route.path === item.to
                        ? 'bg-leaf-soft font-semibold text-moss'
                        : 'text-muted hover:text-ink'
                "
            >
                <span class="text-base leading-none" aria-hidden="true">{{ item.icon }}</span>
                <span class="max-w-full truncate">{{ item.label }}</span>
            </router-link>
        </div>
    </nav>
</template>
