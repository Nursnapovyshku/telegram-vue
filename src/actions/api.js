export async function request(path, options = {}) {
  const token = localStorage.getItem('token')
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem('token')
      window.dispatchEvent(new Event('auth-expired'))
    }
    throw new Error(data.message || 'Не удалось выполнить запрос')
  }
  return data
}
