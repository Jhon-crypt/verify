import { NextRequest, NextResponse } from 'next/server'
import { CountryOption } from '@/types/signup'
import Logger from '@/lib/logger'

// Common countries for identity verification services
const countries: CountryOption[] = [
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬', dialCode: '+234' },
  { code: 'GH', name: 'Ghana', flag: '🇬🇭', dialCode: '+233' },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪', dialCode: '+254' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦', dialCode: '+27' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬', dialCode: '+20' },
  { code: 'US', name: 'United States', flag: '🇺🇸', dialCode: '+1' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', dialCode: '+44' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', dialCode: '+1' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', dialCode: '+61' },
  { code: 'IN', name: 'India', flag: '🇮🇳', dialCode: '+91' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', dialCode: '+65' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', dialCode: '+971' },
  { code: 'FR', name: 'France', flag: '🇫🇷', dialCode: '+33' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', dialCode: '+49' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹', dialCode: '+39' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', dialCode: '+34' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', dialCode: '+55' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽', dialCode: '+52' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', dialCode: '+54' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', dialCode: '+81' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷', dialCode: '+82' },
  { code: 'CN', name: 'China', flag: '🇨🇳', dialCode: '+86' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺', dialCode: '+7' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷', dialCode: '+90' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', dialCode: '+966' }
]

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  const organizationId = '00000000-0000-0000-0000-000000000001'; // Default org for now

  try {
    // Log countries list request
    await Logger.logActivity({
      organizationId,
      actorType: 'user', // In production, determine from session
      action: 'read',
      resourceType: 'countries_list',
      eventType: 'countries_list_requested',
      eventCategory: 'reference_data',
      severity: 'info',
      title: 'Countries List Requested',
      description: 'Fetching supported countries list',
      context: { 
        totalCountries: countries.length,
        organizationId
      },
      ...Logger.getRequestInfo(request)
    });

    // Sort countries alphabetically
    const sortedCountries = countries.sort((a, b) => a.name.localeCompare(b.name))
    
    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      '/api/countries',
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({
      success: true,
      countries: sortedCountries
    })
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Countries API error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'countries_fetch_error',
      errorMessage: error,
      component: 'countries',
      operation: 'fetch_countries',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/countries',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({
      success: false,
      error: 'Failed to fetch countries'
    }, { status: 500 })
  }
} 