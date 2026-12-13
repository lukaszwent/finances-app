import { MoneyCents } from '../money.types';

const EQUAL_SPLIT_RATIO = 0.5;
const TIE_EPSILON = 1e-12;

export function allocateByWeights(
    totalCents: MoneyCents,
    weights: readonly [number, number],
): [MoneyCents, MoneyCents] {
    if (!Number.isInteger(totalCents)) {
        throw new Error(`totalCents must be an integer, received ${totalCents}`);
    }

    const [rawWeight1, rawWeight2] = weights;

    if (
        !Number.isFinite(rawWeight1) ||
        !Number.isFinite(rawWeight2) ||
        rawWeight1 < 0 ||
        rawWeight2 < 0
    ) {
        throw new Error('Weights must be non-negative finite numbers');
    }

    if (totalCents === 0) {
        return [0, 0];
    }

    const weightSum = rawWeight1 + rawWeight2;
    const w1 = weightSum === 0 ? EQUAL_SPLIT_RATIO : rawWeight1 / weightSum;
    const w2 = weightSum === 0 ? EQUAL_SPLIT_RATIO : rawWeight2 / weightSum;
    const sign = totalCents < 0 ? -1 : 1;
    const absTotal = Math.abs(totalCents);
    const exact1 = absTotal * w1;
    const exact2 = absTotal * w2;
    const floor1 = Math.floor(exact1);
    const floor2 = Math.floor(exact2);
    const remaining = absTotal - (floor1 + floor2);
    let share1 = floor1;
    let share2 = floor2;

    if (remaining > 0) {
        const rem1 = exact1 - floor1;
        const rem2 = exact2 - floor2;

        if (Math.abs(rem1 - rem2) <= TIE_EPSILON) {
            if (w2 > w1) {
                share2 += remaining;
            } else {
                share1 += remaining;
            }
        } else if (rem1 > rem2) {
            share1 += remaining;
        } else {
            share2 += remaining;
        }
    }

    const signed1 = share1 === 0 ? 0 : sign * share1;
    const signed2 = share2 === 0 ? 0 : sign * share2;

    return [signed1, signed2];
}
