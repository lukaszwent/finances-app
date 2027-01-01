const BPS_PER_PERCENT = 100;
const PERCENT_FORMATTER = new Intl.NumberFormat('pl-PL', {
    maximumFractionDigits: 2,
});

export function formatSharePercent(bps: number): string {
    const value = bps === 0 ? 0 : bps / BPS_PER_PERCENT;

    return `${PERCENT_FORMATTER.format(value)}%`;
}

export function formatPolishList(items: readonly string[]): string {
    const count = items.length;

    if (count === 0) {
        return '';
    }

    if (count === 1) {
        return items[0];
    }

    if (count === 2) {
        return `${items[0]} i ${items[1]}`;
    }

    return `${items.slice(0, -1).join(', ')} i ${items[count - 1]}`;
}
