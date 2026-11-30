const numberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return `Rp${numberFormatter.format(amount)}`;
}

export function formatSignedRupiah(amount: number): string {
  if (amount > 0) {
    return `+${formatRupiah(amount)}`;
  }

  if (amount < 0) {
    return `-${formatRupiah(Math.abs(amount))}`;
  }

  return formatRupiah(0);
}
