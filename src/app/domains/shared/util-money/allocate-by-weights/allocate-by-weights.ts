import { MoneyCents } from '../money.types';

const EQUAL_SPLIT_RATIO: number = 0.5;
const TIE_EPSILON: number = 1e-12;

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

    const weightSum: number = rawWeight1 + rawWeight2;
    const w1: number = weightSum === 0 ? EQUAL_SPLIT_RATIO : rawWeight1 / weightSum;
    const w2: number = weightSum === 0 ? EQUAL_SPLIT_RATIO : rawWeight2 / weightSum;
    const sign: number = totalCents < 0 ? -1 : 1;
    const absTotal: number = Math.abs(totalCents);
    const exact1: number = absTotal * w1;
    const exact2: number = absTotal * w2;
    const floor1: number = Math.floor(exact1);
    const floor2: number = Math.floor(exact2);
    const remaining: number = absTotal - (floor1 + floor2);
    let share1: number = floor1;
    let share2: number = floor2;

    if (remaining > 0) {
        const rem1: number = exact1 - floor1;
        const rem2: number = exact2 - floor2;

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

    const signed1: MoneyCents = share1 === 0 ? 0 : sign * share1;
    const signed2: MoneyCents = share2 === 0 ? 0 : sign * share2;

    return [signed1, signed2];
}
