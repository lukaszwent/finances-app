import { allocateByWeights } from '@finances-app/shared/util-money/allocate-by-weights/allocate-by-weights';
import {
    normalizeCustomShareBasisPoints,
    TOTAL_BASIS_POINTS,
} from '../normalize-custom-shares/normalize-custom-shares';
import { HouseholdRatioInput, HouseholdRatioResult } from '../ratio.types';

export function calculateHouseholdRatio(input: HouseholdRatioInput): HouseholdRatioResult {
    const sanitizedMembers = input.members.map((member) => ({
        memberId: member.memberId,
        incomeCents: Math.max(0, Math.round(member.incomeCents)),
    }));
    const totalIncomeCents = sanitizedMembers.reduce((sum, member) => sum + member.incomeCents, 0);

    if (sanitizedMembers.length === 0) {
        return {
            shares: [],
            totalIncomeCents: 0,
            isFallbackEqual: true,
        };
    }

    if (input.mode === 'CUSTOM') {
        const normalized = normalizeCustomShareBasisPoints(
            sanitizedMembers.map((member) => member.memberId),
            input.customShareBasisPointsByMemberId,
        );

        return {
            shares: sanitizedMembers.map((member) => {
                const shareBasisPoints = normalized[member.memberId];

                return {
                    memberId: member.memberId,
                    incomeCents: member.incomeCents,
                    weight: shareBasisPoints / TOTAL_BASIS_POINTS,
                    shareBasisPoints,
                };
            }),
            totalIncomeCents,
            isFallbackEqual: false,
        };
    }

    if (totalIncomeCents === 0) {
        const equalBasisPoints = allocateByWeights(
            TOTAL_BASIS_POINTS,
            sanitizedMembers.map(() => 0),
        );
        const equalWeight = 1 / sanitizedMembers.length;

        return {
            shares: sanitizedMembers.map((member, index) => ({
                memberId: member.memberId,
                incomeCents: 0,
                weight: equalWeight,
                shareBasisPoints: equalBasisPoints[index],
            })),
            totalIncomeCents: 0,
            isFallbackEqual: true,
        };
    }

    const allocatedBasisPoints = allocateByWeights(
        TOTAL_BASIS_POINTS,
        sanitizedMembers.map((member) => member.incomeCents),
    );

    return {
        shares: sanitizedMembers.map((member, index) => ({
            memberId: member.memberId,
            incomeCents: member.incomeCents,
            weight: member.incomeCents / totalIncomeCents,
            shareBasisPoints: allocatedBasisPoints[index],
        })),
        totalIncomeCents,
        isFallbackEqual: false,
    };
}
