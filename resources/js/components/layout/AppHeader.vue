<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Check, ChevronDown, Link2, LogOut, Plus, Tags, User, Users, Wallet } from 'lucide-vue-next';
import { useAuthStore } from '../../stores/auth';
import { useDashboardStore } from '../../stores/dashboard';
import { useGroupStore } from '../../stores/group';
import { useTransactionStore } from '../../stores/transaction';
import { useUiStore } from '../../stores/ui';

const authStore = useAuthStore();
const dashboardStore = useDashboardStore();
const groupStore = useGroupStore();
const transactionStore = useTransactionStore();
const uiStore = useUiStore();
const route = useRoute();
const router = useRouter();

const isLoggingOut = ref(false);
const menuOpen = ref(false);
const scopeMenuOpen = ref(false);
const avatarFailed = ref(false);
const menuContainerRef = ref(null);
const scopeContainerRef = ref(null);

const navItems = [
    { label: 'ภาพรวม', to: '/dashboard' },
    { label: 'ประวัติ', to: '/history' },
    { label: 'คำสั่งลัด', to: '/shortcuts' },
    { label: 'เชื่อม LINE', to: '/line-connection' },
];

const pageTitle = computed(() => route.meta?.title || 'จดตังค์');
const hasGroups = computed(() => groupStore.groups.length > 0);
const activeScopeLabel = computed(() => groupStore.activeGroup?.name || 'บัญชีส่วนตัว');
const isLineConnected = computed(() => Boolean(authStore.user?.has_line_connection));
const avatarUrl = computed(() => (avatarFailed.value ? '' : authStore.user?.avatar_url || ''));
const userInitial = computed(() => {
    const name = authStore.user?.name?.trim();
    return name ? name.charAt(0).toUpperCase() : 'U';
});

watch(
    () => authStore.user?.avatar_url,
    () => {
        avatarFailed.value = false;
    },
);

watch(
    () => route.fullPath,
    () => {
        menuOpen.value = false;
        scopeMenuOpen.value = false;
    },
);

const handleOutsideClick = (event) => {
    if (menuOpen.value && menuContainerRef.value && !menuContainerRef.value.contains(event.target)) {
        menuOpen.value = false;
    }

    if (scopeMenuOpen.value && scopeContainerRef.value && !scopeContainerRef.value.contains(event.target)) {
        scopeMenuOpen.value = false;
    }
};

const handleKeydown = (event) => {
    if (event.key === 'Escape') {
        menuOpen.value = false;
        scopeMenuOpen.value = false;
    }
};

const onSelectScope = (groupId, label) => {
    const changed = groupStore.activeGroupId !== (groupId ?? null);
    groupStore.setActiveGroup(groupId ?? null);
    scopeMenuOpen.value = false;

    if (!changed) {
        return;
    }

    if (route.path === '/dashboard') {
        dashboardStore.fetchDashboard(dashboardStore.period);
    } else if (route.path === '/history') {
        const activePeriod = route.query.period || dashboardStore.period || 'summary_month';
        transactionStore.fetchTransactions({
            period: activePeriod,
            page: 1,
        });
    }

    uiStore.toastInfo(`สลับเป็น: ${label}`);
};

onMounted(() => {
    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleKeydown);
    groupStore.fetchGroups().catch(() => {});
});

onUnmounted(() => {
    document.removeEventListener('click', handleOutsideClick);
    document.removeEventListener('keydown', handleKeydown);
});

const onLogout = async () => {
    if (authStore.loading || isLoggingOut.value) {
        return;
    }

    menuOpen.value = false;

    const confirmed = await uiStore.confirm({
        title: 'ออกจากระบบ',
        message: 'คุณต้องการออกจากระบบใช่หรือไม่?',
        confirmLabel: 'ออกจากระบบ',
        tone: 'danger',
    });

    if (!confirmed) {
        return;
    }

    isLoggingOut.value = true;

    try {
        await authStore.logout();
        uiStore.toastInfo('ออกจากระบบแล้ว');
        router.push('/login');
    } finally {
        isLoggingOut.value = false;
    }
};
</script>

<template>
    <header
        class="sticky top-0 z-30 -mx-4 -mt-4 mb-4 border-b border-ink/10 bg-card/90 px-4 pb-2.5 backdrop-blur-md md:-mx-6 md:-mt-8 md:mb-6 md:px-6"
        style="padding-top: max(0.625rem, env(safe-area-inset-top, 0px))"
    >
        <div class="mx-auto flex max-w-[1120px] items-center justify-between gap-3">
            <!-- Left: Brand mark + dynamic route title + scope pill -->
            <div class="flex min-w-0 items-center gap-2.5">
                <router-link
                    to="/dashboard"
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss text-white shadow-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                    aria-label="จดตังค์ หน้าหลัก"
                >
                    <Wallet class="h-4 w-4" aria-hidden="true" />
                </router-link>

                <div class="min-w-0">
                    <div class="flex items-center gap-2">
                        <h1 class="truncate text-base font-semibold text-ink sm:text-lg">
                            {{ pageTitle }}
                        </h1>

                        <div v-if="hasGroups" ref="scopeContainerRef" class="relative shrink-0">
                            <button
                                type="button"
                                class="inline-flex max-w-[140px] cursor-pointer items-center gap-1 rounded-full border border-emerald-200 bg-leaf-soft/70 px-2.5 py-0.5 text-[11px] font-medium text-moss transition-colors hover:bg-leaf-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss sm:max-w-[200px]"
                                aria-haspopup="menu"
                                :aria-expanded="scopeMenuOpen"
                                aria-label="สลับสมุดบัญชี"
                                @click="scopeMenuOpen = !scopeMenuOpen"
                            >
                                <component
                                    :is="groupStore.activeGroupId ? Users : User"
                                    class="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                <span class="truncate">{{ activeScopeLabel }}</span>
                                <ChevronDown
                                    class="h-3 w-3 shrink-0 transition-transform duration-150"
                                    :class="{ 'rotate-180': scopeMenuOpen }"
                                    aria-hidden="true"
                                />
                            </button>

                            <Transition
                                enter-active-class="transition duration-150 ease-out"
                                enter-from-class="scale-95 opacity-0 -translate-y-1"
                                enter-to-class="scale-100 opacity-100 translate-y-0"
                                leave-active-class="transition duration-100 ease-in"
                                leave-from-class="scale-100 opacity-100 translate-y-0"
                                leave-to-class="scale-95 opacity-0 -translate-y-1"
                            >
                                <div
                                    v-if="scopeMenuOpen"
                                    role="menu"
                                    aria-label="เลือกสมุดบัญชี"
                                    class="absolute left-0 mt-2 w-56 origin-top-left rounded-2xl border border-emerald-200/90 bg-card p-1.5 shadow-xl"
                                >
                                    <button
                                        type="button"
                                        role="menuitem"
                                        class="flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-sm transition-colors hover:bg-emerald-50"
                                        :class="groupStore.activeGroupId === null ? 'bg-leaf-soft/70 font-semibold text-moss' : 'text-ink'"
                                        @click="onSelectScope(null, 'บัญชีส่วนตัว')"
                                    >
                                        <span class="flex min-w-0 items-center gap-2">
                                            <User class="h-4 w-4 shrink-0 text-moss" aria-hidden="true" />
                                            <span class="truncate">บัญชีส่วนตัว</span>
                                        </span>
                                        <Check
                                            v-if="groupStore.activeGroupId === null"
                                            class="h-4 w-4 shrink-0 text-moss"
                                            aria-hidden="true"
                                        />
                                    </button>

                                    <button
                                        v-for="group in groupStore.groups"
                                        :key="group.id"
                                        type="button"
                                        role="menuitem"
                                        class="flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-sm transition-colors hover:bg-emerald-50"
                                        :class="groupStore.activeGroupId === group.id ? 'bg-leaf-soft/70 font-semibold text-moss' : 'text-ink'"
                                        @click="onSelectScope(group.id, group.name)"
                                    >
                                        <span class="flex min-w-0 items-center gap-2">
                                            <Users class="h-4 w-4 shrink-0 text-moss" aria-hidden="true" />
                                            <span class="truncate">{{ group.name }}</span>
                                        </span>
                                        <Check
                                            v-if="groupStore.activeGroupId === group.id"
                                            class="h-4 w-4 shrink-0 text-moss"
                                            aria-hidden="true"
                                        />
                                    </button>
                                </div>
                            </Transition>
                        </div>

                        <span
                            v-else
                            class="hidden shrink-0 rounded-full border border-emerald-200 bg-leaf-soft/70 px-2 py-0.5 text-[11px] font-medium text-moss sm:inline-flex"
                        >
                            บัญชีส่วนตัว
                        </span>
                    </div>
                </div>
            </div>

            <!-- Center (Desktop): Navigation links + Quick-Add CTA -->
            <nav aria-label="เมนูหลักเดสก์ท็อป" class="hidden items-center gap-1 md:flex">
                <router-link
                    v-for="item in navItems"
                    :key="item.to"
                    :to="item.to"
                    :aria-current="route.path === item.to ? 'page' : undefined"
                    class="rounded-xl px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                    :class="
                        route.path === item.to
                            ? 'bg-leaf-soft font-semibold text-moss'
                            : 'text-muted hover:bg-emerald-50/70 hover:text-ink'
                    "
                >
                    {{ item.label }}
                </router-link>

                <button
                    type="button"
                    class="jt-button jt-button-primary ml-2 min-h-[38px] px-3.5 py-1.5 text-sm shadow-sm"
                    @click="uiStore.openQuickAdd()"
                >
                    <Plus class="h-4 w-4" aria-hidden="true" />
                    <span>จดรายการ</span>
                </button>
            </nav>

            <!-- Right: LINE connection pill + User avatar dropdown -->
            <div class="flex shrink-0 items-center gap-2">
                <router-link
                    to="/line-connection"
                    class="hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss sm:inline-flex"
                    :class="
                        isLineConnected
                            ? 'border-emerald-200 bg-emerald-50/90 text-emerald-800 hover:bg-emerald-100/80'
                            : 'border-amber-200 bg-amber-50/90 text-amber-800 hover:bg-amber-100/80'
                    "
                >
                    <span
                        class="h-2 w-2 rounded-full"
                        :class="isLineConnected ? 'bg-line' : 'bg-amber-500'"
                        aria-hidden="true"
                    />
                    <span>{{ isLineConnected ? 'เชื่อม LINE แล้ว' : 'เชื่อม LINE' }}</span>
                </router-link>

                <div ref="menuContainerRef" class="relative">
                    <button
                        type="button"
                        class="flex min-h-[40px] items-center gap-1.5 rounded-full border border-emerald-200/80 bg-white/90 p-1 pr-2 text-sm font-medium text-ink transition-colors hover:border-moss/50 hover:bg-emerald-50/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                        aria-haspopup="menu"
                        :aria-expanded="menuOpen"
                        aria-label="เมนูผู้ใช้งาน"
                        @click="menuOpen = !menuOpen"
                    >
                        <img
                            v-if="avatarUrl"
                            :src="avatarUrl"
                            :alt="authStore.user?.name ?? 'รูปโปรไฟล์'"
                            class="h-7 w-7 rounded-full object-cover"
                            @error="avatarFailed = true"
                        />
                        <span
                            v-else
                            class="flex h-7 w-7 items-center justify-center rounded-full bg-leaf-soft text-xs font-bold text-moss"
                        >
                            {{ userInitial }}
                        </span>
                        <ChevronDown
                            class="h-3.5 w-3.5 text-muted transition-transform duration-150"
                            :class="{ 'rotate-180': menuOpen }"
                            aria-hidden="true"
                        />
                    </button>

                    <Transition
                        enter-active-class="transition duration-150 ease-out"
                        enter-from-class="scale-95 opacity-0 -translate-y-1"
                        enter-to-class="scale-100 opacity-100 translate-y-0"
                        leave-active-class="transition duration-100 ease-in"
                        leave-from-class="scale-100 opacity-100 translate-y-0"
                        leave-to-class="scale-95 opacity-0 -translate-y-1"
                    >
                        <div
                            v-if="menuOpen"
                            role="menu"
                            aria-label="เมนูบัญชีผู้ใช้"
                            class="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-emerald-200/90 bg-card p-1.5 shadow-xl"
                        >
                            <div class="border-b border-ink/10 px-3 py-2.5">
                                <p class="truncate text-sm font-semibold text-ink">
                                    {{ authStore.user?.name ?? 'ผู้ใช้งาน' }}
                                </p>
                                <p
                                    v-if="authStore.user?.email"
                                    class="truncate text-xs text-muted"
                                >
                                    {{ authStore.user.email }}
                                </p>
                            </div>

                            <div class="py-1">
                                <router-link
                                    to="/categories"
                                    role="menuitem"
                                    class="flex min-h-[40px] items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink transition-colors hover:bg-emerald-50"
                                    @click="menuOpen = false"
                                >
                                    <Tags class="h-4 w-4 text-moss" aria-hidden="true" />
                                    <span>จัดการหมวดหมู่</span>
                                </router-link>

                                <router-link
                                    to="/line-connection"
                                    role="menuitem"
                                    class="flex min-h-[40px] items-center justify-between rounded-xl px-3 py-2 text-sm text-ink transition-colors hover:bg-emerald-50"
                                    @click="menuOpen = false"
                                >
                                    <span class="flex items-center gap-2">
                                        <Link2 class="h-4 w-4 text-moss" aria-hidden="true" />
                                        <span>เชื่อมต่อ LINE</span>
                                    </span>
                                    <span
                                        class="h-2 w-2 rounded-full"
                                        :class="isLineConnected ? 'bg-line' : 'bg-amber-500'"
                                        aria-hidden="true"
                                    />
                                </router-link>

                                <button
                                    type="button"
                                    role="menuitem"
                                    class="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-red-50 disabled:opacity-60"
                                    :disabled="authStore.loading || isLoggingOut"
                                    @click="onLogout"
                                >
                                    <LogOut class="h-4 w-4" aria-hidden="true" />
                                    <span>{{ isLoggingOut ? 'กำลังออกจากระบบ...' : 'ออกจากระบบ' }}</span>
                                </button>
                            </div>
                        </div>
                    </Transition>
                </div>
            </div>
        </div>
    </header>
</template>
