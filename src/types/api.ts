export interface ApiKey {
  id: string;
  name: string;
  key: string;
  keyPrefix?: string;
  permissions?: Record<string, unknown>;
  allowedEndpoints?: string | null;
  rateLimitPerMinute?: number;
  rateLimitPerHour?: number;
  rateLimitPerDay?: number;
  allowedIps?: string | null;
  status: 'active' | 'inactive' | 'revoked' | 'expired';
  expiresAt?: string | null;
  lastUsed?: string | null;
  lastUsedIp?: string | null;
  totalRequests?: number;
  createdAt: string;
  updatedAt?: string;
} 