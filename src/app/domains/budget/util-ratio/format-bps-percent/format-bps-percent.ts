const BPS_PER_PERCENT = 100;
const PERCENT_FORMATTER: Intl.NumberFormat = new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export function formatBpsPercent(bps: number): string {
    return `${PERCENT_FORMATTER.format(bps / BPS_PER_PERCENT)}%`;
}
