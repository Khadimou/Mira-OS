export function money(n: number | string | null | undefined, currency = 'FCFA'): string {
  const v = Math.round(Number(n) || 0);
  return `${v.toLocaleString('fr-FR')} ${currency}`;
}

export function fcfa(n: number | string | null | undefined): string {
  return money(n, 'FCFA');
}

export function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
