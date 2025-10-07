export function saveSwapHistory(entry: any) {
  try {
    const old = JSON.parse(localStorage.getItem('katana-swap-history') || '[]')
    old.unshift(entry)
    const trimmed = old.slice(0, 20) // keep latest 20
    localStorage.setItem('katana-swap-history', JSON.stringify(trimmed))
  } catch {}
}

export function getSwapHistory() {
  try {
    return JSON.parse(localStorage.getItem('katana-swap-history') || '[]')
  } catch {
    return []
  }
}
