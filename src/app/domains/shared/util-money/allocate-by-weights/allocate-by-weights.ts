import { MoneyCents } from '../money.types';

const TIE_EPSILON = 1e-12;

export function allocateByWeights(
    totalCents: MoneyCents,
    weights: readonly [number, number],
): [MoneyCents, MoneyCents];
export function allocateByWeights(totalCents: MoneyCents, weights: readonly number[]): MoneyCents[];
export function allocateByWeights(
    totalCents: MoneyCents,
    weights: readonly number[],
): MoneyCents[] {
    if (!Number.isInteger(totalCents)) {
        throw new Error(`totalCents must be an integer, received ${totalCents}`);
    }

    if (weights.length === 0) {
        return [];
    }

    for (const weight of weights) {
        if (!Number.isFinite(weight) || weight < 0) {
            throw new Error('Weights must be non-negative finite numbers');
        }
    }

    if (totalCents === 0) {
        return weights.map(() => 0);
    }

    const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
    const normalizedWeights =
        weightSum === 0
            ? weights.map(() => 1 / weights.length)
            : weights.map((weight) => weight / weightSum);
    const sign = totalCents < 0 ? -1 : 1;
    const absTotal = Math.abs(totalCents);
    const parts = normalizedWeights.map((weight, index) => {
        const exact = absTotal * weight;
        const floor = Math.floor(exact);

        return {
            index,
            weight,
            share: floor,
            remainder: exact - floor,
        };
    });
    const remaining = absTotal - parts.reduce((sum, part) => sum + part.share, 0);

    if (remaining > 0) {
        const ranked = [...parts].sort((a, b) => {
            if (Math.abs(a.remainder - b.remainder) > TIE_EPSILON) {
                return b.remainder - a.remainder;
            }

            if (Math.abs(a.weight - b.weight) > TIE_EPSILON) {
                return b.weight - a.weight;
            }

            return a.index - b.index;
        });

        for (let i = 0; i < remaining; i += 1) {
            ranked[i % ranked.length].share += 1;
        }
    }

    return parts.map((part) => (part.share === 0 ? 0 : sign * part.share));
}
