<script setup>
defineProps({
  orders: { type: Array, required: true },
})
const emit = defineEmits(['update-status'])

function priorityLevel(score) {
  if (score >= 70) return 'high'
  if (score >= 40) return 'medium'
  return 'low'
}
</script>

<template>
  <div class="table-wrap" role="region" aria-label="Production orders" tabindex="0">
    <table>
      <caption class="sr-only">Production orders</caption>
      <thead>
        <tr>
          <th scope="col">Order ID</th>
          <th scope="col">Product Name</th>
          <th scope="col">Quantity</th>
          <th scope="col">Status</th>
          <th scope="col">Due Date</th>
          <th scope="col">Priority</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!orders.length">
          <td colspan="7">No orders yet.</td>
        </tr>
        <tr v-for="order in orders" :key="order.id">
          <td :title="order.id">#{{ order.id.slice(-6) }}</td>
          <td>{{ order.productName }}</td>
          <td>{{ order.quantity }}</td>
          <td>
            <span class="badge" :class="order.status.replace(' ', '-').toLowerCase()">
              {{ order.status }}
            </span>
          </td>
          <td>{{ order.dueDate }}</td>
          <td>
            <span class="badge" :class="`priority-${priorityLevel(order.priorityScore)}`">
              {{ order.priorityScore }}
            </span>
          </td>
          <td class="actions">
            <button
              v-if="order.status === 'Pending'"
              type="button"
              class="btn"
              :aria-label="`Start order ${order.productName}`"
              @click="emit('update-status', order.id, 'In Progress')"
            >
              Start
            </button>
            <template v-else-if="order.status === 'In Progress'">
              <button
                type="button"
                class="btn"
                :aria-label="`Move order ${order.productName} back to Pending`"
                @click="emit('update-status', order.id, 'Pending')"
              >
                Back to Pending
              </button>
              <button
                type="button"
                class="btn"
                :aria-label="`Complete order ${order.productName}`"
                @click="emit('update-status', order.id, 'Completed')"
              >
                Complete
              </button>
            </template>
            <span v-else>Done</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
