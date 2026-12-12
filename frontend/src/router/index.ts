import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'landing', component: () => import('@/pages/LandingPage.vue'), meta: { public: true } },
    { path: '/login', name: 'login', component: () => import('@/pages/LoginPage.vue'), meta: { public: true, guestOnly: true } },
    { path: '/register', name: 'register', component: () => import('@/pages/RegisterPage.vue'), meta: { public: true, guestOnly: true } },
    { path: '/dashboard', name: 'dashboard', meta: { ownerOnly: true },
      component: () => import('@/pages/DashboardPage.vue') },
    { path: '/products', name: 'products',
      component: () => import('@/pages/ProductsPage.vue') },
    { path: '/admin', name: 'admin', meta: { ownerOnly: true },
      component: () => import('@/pages/AdminPage.vue') },
    { path: '/products/:id', name: 'product-detail', props: true,
      component: () => import('@/pages/ProductDetailPage.vue') },
    { path: '/alerts', name: 'alerts', meta: { ownerOnly: true },
      component: () => import('@/pages/AlertsPage.vue') },
    { path: '/sales', name: 'sale',
      component: () => import('@/pages/SalesPage.vue') },
    { path: '/new-sale', name: 'new-sales',
      component: () => import('@/pages/NewSalePage.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found',
      component: () => import('@/pages/NotFoundPage.vue') },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  return auth.restoreSession().then(() => {
    if (to.name === 'landing' && auth.currentUser) {
      return { name: auth.currentUser.role === 'OWNER' ? 'dashboard' : 'new-sales' }
    }
    if (to.meta.guestOnly && auth.currentUser) {
      return { name: auth.currentUser.role === 'OWNER' ? 'dashboard' : 'new-sales' }
    }
    if (!to.meta.public && !auth.currentUser) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (to.meta.ownerOnly && auth.currentUser?.role !== 'OWNER') {
      return { name: 'products', query: { denied: '1' } }
    }
  })
})

export default router
