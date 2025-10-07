export function recordAnalytics(entry: any) {
  try {
    const data = JSON.parse(localStorage.getItem('katana-analytics') || '{}')
    const day = new Date().toISOString().slice(0, 10)
    if (!data[day]) data[day] = { volume: 0, fees: 0 }
    data[day].volume += Number(entry.amount)
    data[day].fees += Number(entry.fee)
    localStorage.setItem('katana-analytics', JSON.stringify(data))
  } catch {}
}

export function getAnalytics() {
  try {
    return JSON.parse(localStorage.getItem('katana-analytics') || '{}')
  } catch {
    return {}
  }
}