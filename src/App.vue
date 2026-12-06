<script setup>
import { watch, onMounted } from 'vue'
import { useAuthStore } from './stores/auth'
import { useOrdersStore } from './stores/orders'
import AuthForm from './components/AuthForm.vue'
import OrderForm from './components/OrderForm.vue'
import OrderTable from './components/OrderTable.vue'

const auth = useAuthStore()
const orders = useOrdersStore()

onMounted(() => {
  if (auth.isAuthenticated) orders.fetchOrders(1)
})

watch(
  () => auth.isAuthenticated,
  (loggedIn) => {
    if (loggedIn) orders.fetchOrders(1)
  }
)
</script>

<template>
  <header class="topbar">
    <h1>SuDu AI · Production Orders</h1>
    <div v-if="auth.isAuthenticated" class="session">
      <span>{{ auth.email }}</span>
      <button type="button" class="btn" @click="auth.logout">Log out</button>
    </div>
  </header>

  <main>
    <AuthForm v-if="!auth.isAuthenticated" />

    <template v-else>
      <OrderForm />

      <section class="card" aria-labelledby="orders-title">
        <h2 id="orders-title">Orders</h2>
        <p v-if="orders.error" class="error" role="alert">{{ orders.error }}</p>
        <p v-if="orders.loading" role="status">Loading orders…</p>

        <OrderTable
          :orders="orders.items"
          @update-status="(id, status) => orders.updateStatus(id, status)"
        />

        <nav class="pagination" aria-label="Pagination">
          <button
            type="button"
            class="btn"
            :disabled="orders.meta.page <= 1"
            @click="orders.fetchOrders(orders.meta.page - 1)"
          >
            Previous
          </button>
          <span aria-live="polite">Page {{ orders.meta.page }} of {{ orders.meta.totalPages || 1 }}</span>
          <button
            type="button"
            class="btn"
            :disabled="orders.meta.page >= orders.meta.totalPages"
            @click="orders.fetchOrders(orders.meta.page + 1)"
          >
            Next
          </button>
        </nav>
      </section>
    </template>
  </main>
</template>

<style>
:root {
  --bg: #f4f6f8;
  --card: #fff;
  --text: #1f2933;
  --muted: #52606d;
  --primary: #2563eb;
  --border: #d9e2ec;
  --danger: #b91c1c;
}
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); }
h1 { font-size: 1.25rem; margin: 0; }
h2 { font-size: 1.1rem; margin: 0 0 1rem; }

.topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .5rem; padding: 1rem 1.5rem; background: var(--card); border-bottom: 1px solid var(--border); }
.session { display: flex; align-items: center; gap: .75rem; color: var(--muted); }
main { max-width: 1000px; margin: 0 auto; padding: 1.5rem 1rem; display: grid; gap: 1.5rem; }
.card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 1.25rem; }
.auth { max-width: 380px; margin: 2rem auto; width: 100%; }

.field { display: flex; flex-direction: column; gap: .25rem; margin-bottom: .75rem; }
label { font-weight: 600; font-size: .9rem; }
input { padding: .55rem .65rem; border: 1px solid var(--border); border-radius: 6px; font: inherit; }
input[aria-invalid="true"] { border-color: var(--danger); }
:focus-visible { outline: 3px solid var(--primary); outline-offset: 2px; }
.error { color: var(--danger); font-size: .85rem; margin: 0; min-height: 1em; }

.order-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: .5rem 1rem; align-items: start; }
.order-form .btn { grid-column: 1 / -1; justify-self: start; }

.btn { padding: .5rem .9rem; border: 1px solid var(--border); border-radius: 6px; background: var(--card); color: var(--text); font: inherit; cursor: pointer; }
.btn:hover:not(:disabled) { background: var(--bg); }
.btn:disabled { opacity: .5; cursor: not-allowed; }
.btn.primary { background: var(--primary); border-color: var(--primary); color: #fff; }
.btn.primary:hover:not(:disabled) { background: #1d4ed8; }
.link { background: none; border: 0; color: var(--primary); cursor: pointer; margin-top: .75rem; padding: 0; font: inherit; text-decoration: underline; }

.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; min-width: 640px; }
th, td { text-align: left; padding: .65rem .75rem; border-bottom: 1px solid var(--border); }
th { font-size: .8rem; text-transform: uppercase; color: var(--muted); }
.actions { display: flex; gap: .4rem; flex-wrap: wrap; }

.badge { display: inline-block; padding: .15rem .55rem; border-radius: 999px; font-size: .8rem; font-weight: 600; background: #e5e7eb; }
.badge.pending { background: #fef3c7; color: #92400e; }
.badge.in-progress { background: #dbeafe; color: #1e40af; }
.badge.completed { background: #dcfce7; color: #166534; }
.badge.priority-high { background: #fee2e2; color: #991b1b; }
.badge.priority-medium { background: #fef3c7; color: #92400e; }
.badge.priority-low { background: #e5e7eb; color: #374151; }

.pagination { display: flex; align-items: center; justify-content: flex-end; gap: 1rem; margin-top: 1rem; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>