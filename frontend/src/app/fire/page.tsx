'use client';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { FirePlanner } from '@/components/fire/FirePlanner';

/** The FIRE planner (docs/specs/fire-projection.md). */
export default function FirePage() {
  return (
    <ProtectedRoute>
      <FirePlanner />
    </ProtectedRoute>
  );
}
