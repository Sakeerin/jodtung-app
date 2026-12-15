import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

export const sanitizeRedirectPath = (redirect, fallback = '/dashboard') => {
    if (
        typeof redirect === 'string' &&
        redirect.startsWith('/') &&
        !redirect.startsWith('//')
    ) {
        return redirect;
    }

    return fallback;
};

const routes = [
    { path: '/', redirect: '/dashboard' },
    {
        path: '/dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { requiresAuth: true, title: 'ภาพรวม' },
    },
    {
        path: '/shortcuts',
        component: () => import('../views/ShortcutsView.vue'),
        meta: { requiresAuth: true, title: 'คำสั่งลัด' },
    },
    {
        path: '/categories',
        name: 'categories',
        component: () => import('../views/CategoriesView.vue'),
        meta: { requiresAuth: true, title: 'จัดการหมวดหมู่' },
    },
    {
        path: '/line-connection',
        component: () => import('../views/LineConnectionView.vue'),
        meta: { requiresAuth: true, title: 'เชื่อมต่อ LINE' },
    },
    {
        path: '/history',
        component: () => import('../views/HistoryView.vue'),
        meta: { requiresAuth: true, title: 'ประวัติรายการ' },
    },
    {
        path: '/login',
        component: () => import('../views/LoginView.vue'),
        meta: { guestOnly: true, title: 'เข้าสู่ระบบ' },
    },
    {
        path: '/register',
        component: () => import('../views/RegisterView.vue'),
        meta: { guestOnly: true, title: 'สมัครสมาชิก' },
    },
    {
        path: '/auto-login',
        component: () => import('../views/AutoLoginView.vue'),
        meta: { title: 'เข้าสู่ระบบจาก LINE' },
    },
    {
        path: '/:pathMatch(.*)*',
        redirect: () => {
            const authStore = useAuthStore();
            return authStore.isAuthenticated ? '/dashboard' : '/login';
        },
    },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async (to) => {
    const authStore = useAuthStore();

    if (authStore.token && !authStore.user) {
        if (!authStore.userFetchAttempted) {
            try {
                await authStore.fetchCurrentUser();
            } catch (error) {
                if (error.response?.status === 401) {
                    authStore.clearSession();
                }
            }
        } else {
            authStore.fetchCurrentUser().catch((error) => {
                if (error.response?.status === 401) {
                    authStore.clearSession();
                }
            });
        }
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        const safeRedirect = sanitizeRedirectPath(to.fullPath, null);
        return safeRedirect
            ? { path: '/login', query: { redirect: safeRedirect } }
            : { path: '/login' };
    }

    if (to.meta.guestOnly && authStore.isAuthenticated) {
        return { path: sanitizeRedirectPath(to.query.redirect, '/dashboard') };
    }

    return true;
});

router.afterEach((to) => {
    if (typeof document !== 'undefined') {
        document.title = to.meta?.title
            ? `${to.meta.title} | จดตังค์ (JodTung)`
            : 'จดตังค์ (JodTung)';
    }
});

export default router;
