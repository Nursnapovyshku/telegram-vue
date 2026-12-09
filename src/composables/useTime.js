export function useTime() {
  const formatTime = (value) => new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  const formatDate = (value) => new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
  return { formatTime, formatDate }
}
