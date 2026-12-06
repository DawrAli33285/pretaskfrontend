import { ref } from 'vue'
import { defineStore } from 'pinia'
import { request } from '../api/http'
import { useAuthStore } from './auth'

export const useOrdersStore = defineStore('orders', () => {
  const items = ref([])
  const meta = ref({ total: 0, page: 1, limit: 10, totalPages: 1 })
  const loading = ref(false)
  const error = ref('')

  function handleError(err) {
    if (err.status === 401) useAuthStore().logout()
    error.value = err.message
  }

  async function fetchOrders(page = meta.value.page) {
    loading.value = true
    error.value = ''
    try {
      const res = await request(`/orders?page=${page}&limit=${meta.value.limit}`)
      items.value = res.data
      meta.value = res.meta
    } catch (err) {
      handleError(err)
    } finally {
      loading.value = false
    }
  }

  // Rethrows so the form can show field-level errors
  async function createOrder(payload) {
    try {
      await request('/orders', { method: 'POST', body: payload })
    } catch (err) {
      if (err.status === 401) useAuthStore().logout()
      throw err
    }
    await fetchOrders(1)
  }

  async function updateStatus(id, status) {
    error.value = ''
    try {
      const updated = await request(`/orders/${id}`, { method: 'PATCH', body: { status } })
      const i = items.value.findIndex((o) => o.id === id)
      if (i !== -1) items.value[i] = updated
    } catch (err) {
      handleError(err)
    }
  }

  return { items, meta, loading, error, fetchOrders, createOrder, updateStatus }
})