<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppNav from '@/components/AppNav.vue'
import GlobalSearch from '@/components/GlobalSearch.vue'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from '@/i18n'
import router from '@/router'

const auth = useAuthStore()
const route = useRoute()
const { t } = useI18n()
const showChrome = computed(() => Boolean(auth.currentUser && route.name !== 'landing'))

watch(() => auth.sessionExpired, async (expired) => {
  if (expired && !route.meta.public) {
    await router.replace({ name: 'login', query: { redirect: route.fullPath } })
  }
})

async function logout() {
  await auth.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <div class="app-layout">
    <AppNav v-if="showChrome && auth.currentUser" :user-name="auth.currentUser.name" :business-name="auth.currentUser.business.name" :role="auth.currentUser.role" @logout="logout" />

    <div v-if="showChrome" class="mobile-search-bar d-lg-none">
      <GlobalSearch input-id="global-search-mobile" />
    </div>

    <header v-if="showChrome && auth.currentUser" class="topbar d-none d-lg-flex justify-content-between align-items-center px-4 shadow-sm">
      <div class="topbar-search">
        <GlobalSearch input-id="global-search-desktop" />
      </div>
      <div class="d-flex align-items-center gap-3">
        <div class="d-flex align-items-center gap-2">
          <span v-if="auth.currentUser" class="avatar">{{ auth.currentUser.name.charAt(0) }}</span>
          <div class="lh-1">
            <strong v-if="auth.currentUser" class="d-block" style="font-size: 13px">{{ auth.currentUser.name }}</strong>
            <small class="text-muted" style="font-size: 11px">{{ auth.currentUser.business.name }}</small>
          </div>
        </div>
        <span v-if="auth.currentUser" class="badge text-bg-primary">{{ t(auth.currentUser.role) }}</span>
      </div>
    </header>

    <main :class="showChrome ? 'main-content' : 'landing-content'">
      <RouterView />
    </main>
  </div>
</template>

<style>
#app {
  min-height: 100vh;
}

body {
  background: #f6f8fc;
  margin: 0;
}

.app-layout {
  display: flex;
  width: 100%;
  min-height: 100vh;
}

/* Desktop Topbar */
.topbar {
  position: fixed;
  top: 0;
  right: 0;
  left: 220px;
  z-index: 1010;
  height: 64px;
  background: #fff;
  border-bottom: 1px solid #e9edf4;
}

.topbar-search {
  width: min(480px, 55%);
}

.mobile-search-bar {
  position: fixed;
  z-index: 1020;
  top: 58px;
  right: 0;
  left: 0;
  padding: 8px 14px;
  background: #fff;
  border-bottom: 1px solid #e9edf4;
}

.avatar {
  display: grid;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #e2ebff;
  color: #3867ed;
  font-weight: 700;
  font-size: 14px;
}

.main-content {
  width: 100%;
  margin-left: 220px;
  padding: 88px 30px 40px;
  background: #f6f8fc;
  min-height: 100vh;
  box-sizing: border-box;
}

.landing-content {
  width: 100%;
  min-height: 100vh;
  margin: 0;
  padding: 0;
}

/* Mobile Layout (< 992px) */
@media (max-width: 991px) {
  .main-content {
    margin-left: 0;
    padding: 126px 16px 32px;
  }
}

@media (max-width: 575px) {
  .main-content {
    padding: 126px 12px 28px;
  }
}
</style>
