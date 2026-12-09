<template>
  <a-config-provider :theme="{ token: { colorPrimary: '#269bd8', borderRadius: 12, fontFamily: 'Inter, Segoe UI, sans-serif' } }">
    <router-view />
  </a-config-provider>
</template>
