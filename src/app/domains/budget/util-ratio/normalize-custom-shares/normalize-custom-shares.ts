import { allocateByWeights } from '@finances-app/shared/util-money/allocate-by-weights/allocate-by-weights';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { CustomShareBasisPointsMap } from '../ratio.types';

export const TOTAL_BASIS_POINTS = 10_000;

export function normalizeCustomShareBasisPoints(
    memberIds: readonly string[],
    rawShares: Nullable<CustomShareBasisPointsMap>,
): Record<string, number> {
    if (memberIds.length === 0) {
        return {};
    }

    const sanitizedWeights = memberIds.map((id) => {
        const raw = rawShares?.[id];

        if (raw === undefined || !Number.isFinite(raw) || raw < 0) {
            return 0;
        }

        return raw;
    });
    const allocated = allocateByWeights(TOTAL_BASIS_POINTS, sanitizedWeights);
    const result: Record<string, number> = {};

    memberIds.forEach((id, index) => {
        result[id] = allocated[index];
    });

    return result;
}

export function rebalanceCustomShareForMember(
    memberIds: readonly string[],
    currentShares: Nullable<CustomShareBasisPointsMap>,
    changedMemberId: string,
    nextBasisPoints: number,
): Record<string, number> {
    if (memberIds.length === 0) {
        return {};
    }

    if (memberIds.length === 1) {
        return { [memberIds[0]]: TOTAL_BASIS_POINTS };
    }

    const clampedTarget = Number.isFinite(nextBasisPoints)
        ? Math.min(TOTAL_BASIS_POINTS, Math.max(0, Math.round(nextBasisPoints)))
        : Math.round(TOTAL_BASIS_POINTS / memberIds.length);
    const normalizedCurrent = normalizeCustomShareBasisPoints(memberIds, currentShares);
    const remainingMemberIds = memberIds.filter((id) => id !== changedMemberId);
    const remainingTotal = TOTAL_BASIS_POINTS - clampedTarget;
    const remainingWeights = remainingMemberIds.map((id) => normalizedCurrent[id] ?? 0);
    const allocatedRemaining = allocateByWeights(remainingTotal, remainingWeights);
    const result: Record<string, number> = {
        [changedMemberId]: clampedTarget,
    };

    remainingMemberIds.forEach((id, index) => {
        result[id] = allocatedRemaining[index];
    });

    return result;
}
