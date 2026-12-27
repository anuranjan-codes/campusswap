export function formatTimeRemaining(reservedAt) {
  if (!reservedAt) return '48h 00m';
  const reservedMs = typeof reservedAt === 'number' ? reservedAt : new Date(reservedAt).getTime();
  const expiresAt = reservedMs + 48 * 3600 * 1000;
  const diffMs = Math.max(0, expiresAt - Date.now());
  const hrs = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${hrs}h ${String(mins).padStart(2, '0')}m left`;
}

export function daysUntilExpiry(createdAt) {
  const createdMs = typeof createdAt === 'number' ? createdAt : new Date(createdAt).getTime();
  const expiresAt = createdMs + 30 * 86400000;
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / 86400000));
}
