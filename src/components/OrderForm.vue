<script setup>
import { ref } from 'vue'
import { useOrdersStore } from '../stores/orders'

const orders = useOrdersStore()

const productName = ref('')
const quantity = ref('')
const dueDate = ref('')
const fieldErrors = ref({})
const formError = ref('')
const submitting = ref(false)

async function submit() {
  fieldErrors.value = {}
  formError.value = ''
  submitting.value = true
  try {
    await orders.createOrder({
      productName: productName.value,
      quantity: quantity.value,
      dueDate: dueDate.value,
    })
    productName.value = ''
    quantity.value = ''
    dueDate.value = ''
  } catch (err) {
    if (err.errors.length) {
      fieldErrors.value = Object.fromEntries(err.errors.map((e) => [e.field, e.message]))
    } else {
      formError.value = err.message
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="card" aria-labelledby="create-title">
    <h2 id="create-title">New production order</h2>
    <form class="order-form" @submit.prevent="submit" novalidate>
      <div class="field">
        <label for="productName">Product name</label>
        <input
          id="productName"
          v-model="productName"
          type="text"
          maxlength="150"
          required
          :aria-invalid="!!fieldErrors.productName"
          aria-describedby="productName-error"
        />
        <span id="productName-error" class="error" role="alert">{{ fieldErrors.productName }}</span>
      </div>

      <div class="field">
        <label for="quantity">Quantity</label>
        <input
          id="quantity"
          v-model="quantity"
          type="number"
          min="1"
          step="1"
          required
          :aria-invalid="!!fieldErrors.quantity"
          aria-describedby="quantity-error"
        />
        <span id="quantity-error" class="error" role="alert">{{ fieldErrors.quantity }}</span>
      </div>

      <div class="field">
        <label for="dueDate">Due date</label>
        <input
          id="dueDate"
          v-model="dueDate"
          type="date"
          required
          :aria-invalid="!!fieldErrors.dueDate"
          aria-describedby="dueDate-error"
        />
        <span id="dueDate-error" class="error" role="alert">{{ fieldErrors.dueDate }}</span>
      </div>

      <button type="submit" class="btn primary" :disabled="submitting">Create order</button>
    </form>
    <p v-if="formError" class="error" role="alert">{{ formError }}</p>
  </section>
</template>