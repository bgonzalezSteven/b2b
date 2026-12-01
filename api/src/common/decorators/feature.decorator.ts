import { SetMetadata } from '@nestjs/common';
import { MembershipFeature } from '@prisma/client';

export const FEATURE_KEY = 'required_feature';

/**
 * Restricts a route or controller to tenants whose membership enables `feature`.
 */
export const RequiresFeature = (feature: MembershipFeature) =>
  SetMetadata(FEATURE_KEY, feature);
