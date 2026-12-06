<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const mode = ref('login')
const email = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)

async function submit() {
  error.value = ''
  submitting.value = true
  try {
    await auth.authenticate(mode.value, { email: email.value, password: password.value })
  } catch (err) {
    error.value = err.errors?.[0]?.message || err.message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="card auth" aria-labelledby="auth-title">
    <h2 id="auth-title">{{ mode === 'login' ? 'Sign in' : 'Create account' }}</h2>
    <form @submit.prevent="submit" novalidate>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="email" type="email" autocomplete="email" required />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          minlength="6"
          autocomplete="current-password"
          required
        />
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" class="btn primary" :disabled="submitting">
        {{ mode === 'login' ? 'Sign in' : 'Register' }}
      </button>
    </form>
    <button type="button" class="link" @click="mode = mode === 'login' ? 'register' : 'login'">
      {{ mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign in' }}
    </button>
  </section>
</template>