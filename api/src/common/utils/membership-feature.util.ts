import { MembershipFeature } from '@prisma/client';

export interface MembershipFeatureFlags {
  hasKitchen: boolean;
  hasInventory: boolean;
}

const FEATURE_FLAG_MAP: Record<
  MembershipFeature,
  keyof MembershipFeatureFlags
> = {
  [MembershipFeature.KITCHEN]: 'hasKitchen',
  [MembershipFeature.INVENTORY]: 'hasInventory',
};

/**
 * Checks whether a tenant membership includes a given feature flag.
 */
export function hasMembershipFeature(
  membership: MembershipFeatureFlags | null | undefined,
  feature: MembershipFeature,
): boolean {
  if (!membership) return false;
  return Boolean(membership[FEATURE_FLAG_MAP[feature]]);
}
