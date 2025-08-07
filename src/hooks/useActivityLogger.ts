import { useMemo } from 'react';
import { useApiClient } from './useApiClient';
import { useAuth } from '@/lib/auth';
import ActivityLogger from '@/lib/activity-logger';

export function useActivityLogger() {
  const api = useApiClient();
  const { user } = useAuth();

  const logger = useMemo(() => {
    if (!user?.email) return null;
    return new ActivityLogger(api, user.email);
  }, [api, user?.email]);

  return logger;
} 