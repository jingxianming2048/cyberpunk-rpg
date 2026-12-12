import { createRouter, createWebHistory } from 'vue-router'
import { useGameStore } from '@/stores/gameStore.js'
import { useAuthStore } from '@/stores/authStore.js'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/components/auth/LoginPage.vue')
    },
    {
      path: '/',
      name: 'home',
      component: () => import('@/components/home/HomePage.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/setup',
      name: 'setup',
      component: () => import('@/components/setup/SetupWizard.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/game',
      name: 'game',
      component: () => import('@/components/game/GameBoard.vue'),
      meta: { requiresAuth: true },
      beforeEnter: (_to, _from, next) => {
        const game = useGameStore()
        if (game.phase !== 'playing') {
          next('/setup')
        } else {
          next()
        }
      }
    }
  ]
})

// 全局路由守卫：未登录跳 /login
router.beforeEach((to, _from, next) => {
  if (to.meta.requiresAuth) {
    const auth = useAuthStore()
    if (!auth.isLoggedIn) {
      next('/login')
      return
    }
  }
  next()
})

export default router
