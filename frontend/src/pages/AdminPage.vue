<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import CashierFormModal from '@/components/CashierFormModal.vue'
import PaginationControls from '@/components/PaginationControls.vue'
import { usersApi, type UserSummary } from '@/api/users'
import { normalizePaginatedResponse } from '@/api/pagination'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const users = ref<UserSummary[]>([])
const total = ref(0)
const usersStatus = ref<'loading' | 'success' | 'error'>('loading')
const usersError = ref<string | null>(null)
const userActionId = ref<string | null>(null)
const savingUser = ref(false)
const userFormError = ref<string | null>(null)
const notice = ref<string | null>(null)
const showCashierForm = ref(false)
const search = ref('')
const page = ref(1)
const pageSize = 10
let activeRequest = 0

async function loadUsers() {
  const requestId = ++activeRequest
  usersStatus.value = 'loading'
  usersError.value = null
  try {
    const response = normalizePaginatedResponse(
      await usersApi.list({
        page: page.value,
        pageSize,
        search: search.value.trim() || undefined,
      }),
      page.value,
      pageSize,
    )
    if (requestId !== activeRequest) return
    users.value = response.items
    total.value = response.total
    page.value = response.page
    usersStatus.value = 'success'
  } catch (error) {
    if (requestId !== activeRequest) return
    usersStatus.value = 'error'
    usersError.value = error instanceof Error ? error.message : t('Could not load users.')
  }
}

onMounted(() => {
  void loadUsers()
})

watch(search, () => {
  page.value = 1
  void loadUsers()
})

function onPageChange(nextPage: number) {
  page.value = nextPage
  void loadUsers()
}

async function createCashier(data: { name: string; email: string; password: string }) {
  savingUser.value = true
  userFormError.value = null
  try {
    await usersApi.createCashier(data)
    page.value = 1
    await loadUsers()
    showCashierForm.value = false
    notice.value = usersStatus.value === 'success'
      ? t('Cashier account created.')
      : t('Cashier account created; refresh the user list to verify it.')
  } catch (error) {
    userFormError.value = error instanceof Error ? error.message : t('Could not create cashier account.')
  } finally {
    savingUser.value = false
  }
}

async function toggleUser(user: UserSummary) {
  if (!window.confirm(t(user.active ? 'Confirm cashier deactivation.' : 'Confirm cashier activation.'))) return
  userActionId.value = user.id
  notice.value = null
  try {
    const updated = await usersApi.setActive(user.id, !user.active)
    users.value = users.value.map((item) => item.id === updated.id ? updated : item)
    notice.value = `${updated.name} ${t(updated.active ? 'activated.' : 'deactivated.')}`
  } catch (error) {
    usersError.value = error instanceof Error ? error.message : t('Could not update cashier status.')
  } finally {
    userActionId.value = null
  }
}
</script>

<template>
  <section class="admin-page">
    <header class="mb-4">
      <h1 class="page-title mb-1">{{ t('Admin') }}</h1>
      <p class="text-muted mb-0">{{ t('Manage your cashier accounts and staff access.') }}</p>
    </header>

    <div v-if="notice" class="alert alert-success py-2" role="status">{{ notice }}</div>

    <section class="card border-0 shadow-sm mb-4" aria-labelledby="users-heading">
      <div class="card-body">
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
          <div>
            <h2 id="users-heading" class="section-title mb-1">{{ t('Cashier accounts') }}</h2>
            <p class="text-muted small mb-0">{{ t('Only owners can create and manage staff accounts.') }}</p>
          </div>
          <button class="btn btn-primary" type="button" @click="userFormError = null; showCashierForm = true">
            + {{ t('Create cashier') }}
          </button>
        </div>

        <label class="visually-hidden" for="users-search">{{ t('Search users') }}</label>
        <input id="users-search" v-model="search" class="form-control mb-3" type="search" :placeholder="t('Search by name or email')" />

        <p v-if="usersStatus === 'loading'" class="text-muted mb-0" role="status">{{ t('Loading users...') }}</p>
        <div v-else-if="usersStatus === 'error'" class="alert alert-danger mb-0" role="alert">
          {{ usersError }}
          <button class="btn btn-sm btn-outline-danger ms-2" type="button" @click="loadUsers">{{ t('Retry') }}</button>
        </div>
        <template v-else>
          <div v-if="users.length === 0" class="text-muted py-2">
            {{ search.trim() ? t('No users match your search.') : t('No users found.') }}
          </div>
          <template v-else>
            <div class="table-responsive">
              <table class="table align-middle mb-0">
                <thead>
                  <tr><th scope="col">{{ t('Name') }}</th><th scope="col">{{ t('Email') }}</th><th scope="col">{{ t('Role') }}</th><th scope="col">{{ t('Status') }}</th><th scope="col"><span class="visually-hidden">{{ t('Actions') }}</span></th></tr>
                </thead>
                <tbody>
                  <tr v-for="user in users" :key="user.id">
                    <td>{{ user.name }}</td>
                    <td>{{ user.email }}</td>
                    <td>{{ user.role }}</td>
                    <td><span :class="user.active ? 'badge text-bg-success' : 'badge text-bg-secondary'">{{ user.active ? t('Active') : t('Inactive') }}</span></td>
                    <td class="text-end">
                      <button
                        v-if="user.role === 'CASHIER'"
                        class="btn btn-sm"
                        :class="user.active ? 'btn-outline-danger' : 'btn-outline-success'"
                        type="button"
                        :disabled="userActionId === user.id"
                        @click="toggleUser(user)"
                      >
                        {{ userActionId === user.id ? t('Saving...') : user.active ? t('Deactivate') : t('Activate') }}
                      </button>
                      <span v-else class="small text-muted">{{ t('Owner') }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <PaginationControls
              class="pt-3"
              :page="page"
              :page-size="pageSize"
              :total="total"
              item-label="users"
              aria-label="User pages"
              @update:page="onPageChange"
            />
          </template>
        </template>
        <p v-if="usersError && usersStatus === 'success'" class="text-danger small mt-3 mb-0" role="alert">{{ usersError }}</p>
      </div>
    </section>

    <CashierFormModal
      v-if="showCashierForm"
      :pending="savingUser"
      :server-error="userFormError"
      @save="createCashier"
      @cancel="showCashierForm = false"
    />
  </section>
</template>

<style scoped>
.admin-page {
  max-width: 1000px;
}

.page-title {
  color: #172b4d;
  font-size: 26px;
}

.section-title {
  color: #172b4d;
  font-size: 17px;
}
</style>
