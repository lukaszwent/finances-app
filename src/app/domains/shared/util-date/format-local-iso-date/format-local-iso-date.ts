const MONTH_OFFSET = 1;
const PAD_LENGTH = 2;

export function formatLocalIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + MONTH_OFFSET).padStart(PAD_LENGTH, '0');
    const day = String(date.getDate()).padStart(PAD_LENGTH, '0');

    return `${year}-${month}-${day}`;
}
