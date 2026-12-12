<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'

const router = useRouter()
const auth = useAuthStore()

const isRegister = ref(false)
const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    if (isRegister.value) {
      await auth.register(username.value, password.value)
    } else {
      await auth.login(username.value, password.value)
    }
    router.push('/')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="title">赛博朋克</h1>
      <p class="subtitle">AI 文字跑团</p>

      <div class="form">
        <label>
          <span>用户名</span>
          <input v-model="username" type="text" placeholder="输入用户名…" @keydown.enter="submit" />
        </label>
        <label>
          <span>密码</span>
          <input v-model="password" type="password" placeholder="输入密码…" @keydown.enter="submit" />
        </label>

        <p v-if="error" class="error">{{ error }}</p>

        <button class="btn-submit" :disabled="loading" @click="submit">
          {{ loading ? '请稍候…' : (isRegister ? '注册' : '登录') }}
        </button>

        <button class="btn-toggle" @click="isRegister = !isRegister; error = ''">
          {{ isRegister ? '已有账户？登录' : '没有账户？注册' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.login-page {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse at center, #1a1a2e 0%, $bg-dark 70%);
}

.login-card {
  width: 380px;
  padding: 32px;
  background: $bg-panel;
  border: 1px solid $slot-border;
  border-radius: 4px;
}

.title {
  font-family: $font-mono;
  font-size: 24px;
  color: $neon-cyan;
  text-align: center;
}

.subtitle {
  text-align: center;
  color: $text-secondary;
  margin: 4px 0 24px;
  font-size: 13px;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14px;

  label {
    display: flex;
    flex-direction: column;
    gap: 4px;

    span {
      font-size: 12px;
      color: $text-secondary;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    input {
      background: $bg-input;
      border: 1px solid $slot-border;
      color: $text-primary;
      padding: 8px 10px;
      font-family: $font-body;
      font-size: 14px;
      border-radius: 2px;
      outline: none;
      &:focus { border-color: $neon-cyan; }
    }
  }
}

.error {
  color: $neon-red;
  font-family: $font-mono;
  font-size: 12px;
  text-align: center;
  margin: 0;
}

.btn-submit {
  padding: 12px;
  background: transparent;
  border: 1px solid $neon-cyan;
  color: $neon-cyan;
  font-family: $font-mono;
  font-size: 15px;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all 0.2s;
  &:hover:not(:disabled) { background: rgba($neon-cyan, 0.1); box-shadow: 0 0 12px rgba($neon-cyan, 0.2); }
  &:disabled { opacity: 0.4; cursor: default; }
}

.btn-toggle {
  background: transparent;
  border: none;
  color: $text-dim;
  font-size: 12px;
  cursor: pointer;
  text-align: center;
  &:hover { color: $text-secondary; }
}
</style>
