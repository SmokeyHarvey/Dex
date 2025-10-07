export default function TxStatus({ status }: { status?: string | null }) {
  if (!status) return null
  const color =
    status === 'pending'
      ? 'text-yellow-400'
      : status === 'success'
      ? 'text-green-400'
      : 'text-red-400'
  const label =
    status === 'pending'
      ? '⏳ Pending...'
      : status === 'success'
      ? '✅ Confirmed'
      : '❌ Failed'
  return <p className={`text-xs ${color}`}>{label}</p>
}
