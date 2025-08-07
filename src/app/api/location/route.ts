import { NextRequest, NextResponse } from 'next/server';
import Logger from '@/lib/logger';

// This data structure will hold all countries and their states
const locationData = {
  US: {
    name: 'United States',
    states: [
      { code: 'AL', name: 'Alabama' },
      { code: 'AK', name: 'Alaska' },
      { code: 'AZ', name: 'Arizona' },
      { code: 'AR', name: 'Arkansas' },
      { code: 'CA', name: 'California' },
      { code: 'CO', name: 'Colorado' },
      { code: 'CT', name: 'Connecticut' },
      { code: 'DE', name: 'Delaware' },
      { code: 'FL', name: 'Florida' },
      { code: 'GA', name: 'Georgia' },
      { code: 'HI', name: 'Hawaii' },
      { code: 'ID', name: 'Idaho' },
      { code: 'IL', name: 'Illinois' },
      { code: 'IN', name: 'Indiana' },
      { code: 'IA', name: 'Iowa' },
      { code: 'KS', name: 'Kansas' },
      { code: 'KY', name: 'Kentucky' },
      { code: 'LA', name: 'Louisiana' },
      { code: 'ME', name: 'Maine' },
      { code: 'MD', name: 'Maryland' },
      { code: 'MA', name: 'Massachusetts' },
      { code: 'MI', name: 'Michigan' },
      { code: 'MN', name: 'Minnesota' },
      { code: 'MS', name: 'Mississippi' },
      { code: 'MO', name: 'Missouri' },
      { code: 'MT', name: 'Montana' },
      { code: 'NE', name: 'Nebraska' },
      { code: 'NV', name: 'Nevada' },
      { code: 'NH', name: 'New Hampshire' },
      { code: 'NJ', name: 'New Jersey' },
      { code: 'NM', name: 'New Mexico' },
      { code: 'NY', name: 'New York' },
      { code: 'NC', name: 'North Carolina' },
      { code: 'ND', name: 'North Dakota' },
      { code: 'OH', name: 'Ohio' },
      { code: 'OK', name: 'Oklahoma' },
      { code: 'OR', name: 'Oregon' },
      { code: 'PA', name: 'Pennsylvania' },
      { code: 'RI', name: 'Rhode Island' },
      { code: 'SC', name: 'South Carolina' },
      { code: 'SD', name: 'South Dakota' },
      { code: 'TN', name: 'Tennessee' },
      { code: 'TX', name: 'Texas' },
      { code: 'UT', name: 'Utah' },
      { code: 'VT', name: 'Vermont' },
      { code: 'VA', name: 'Virginia' },
      { code: 'WA', name: 'Washington' },
      { code: 'WV', name: 'West Virginia' },
      { code: 'WI', name: 'Wisconsin' },
      { code: 'WY', name: 'Wyoming' }
    ]
  },
  CA: {
    name: 'Canada',
    states: [
      { code: 'AB', name: 'Alberta' },
      { code: 'BC', name: 'British Columbia' },
      { code: 'MB', name: 'Manitoba' },
      { code: 'NB', name: 'New Brunswick' },
      { code: 'NL', name: 'Newfoundland and Labrador' },
      { code: 'NS', name: 'Nova Scotia' },
      { code: 'ON', name: 'Ontario' },
      { code: 'PE', name: 'Prince Edward Island' },
      { code: 'QC', name: 'Quebec' },
      { code: 'SK', name: 'Saskatchewan' },
      { code: 'NT', name: 'Northwest Territories' },
      { code: 'NU', name: 'Nunavut' },
      { code: 'YT', name: 'Yukon' }
    ]
  },
  GB: {
    name: 'United Kingdom',
    states: [
      { code: 'ENG', name: 'England' },
      { code: 'SCT', name: 'Scotland' },
      { code: 'WLS', name: 'Wales' },
      { code: 'NIR', name: 'Northern Ireland' }
    ]
  },
  // Add more countries as needed
};

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  const organizationId = '00000000-0000-0000-0000-000000000001'; // Default org for now

  try {
    const { searchParams } = new URL(request.url);
    const countryCode = searchParams.get('country');

    if (countryCode) {
      // Log states request for specific country
      await Logger.logActivity({
        organizationId,
        actorType: 'user', // In production, determine from session
        action: 'read',
        resourceType: 'location_states',
        eventType: 'states_list_requested',
        eventCategory: 'reference_data',
        severity: 'info',
        title: 'States List Requested',
        description: `Fetching states list for country: ${countryCode}`,
        context: { 
          countryCode,
          organizationId
        },
        ...Logger.getRequestInfo(request)
      });

      // Return states for a specific country
      const country = locationData[countryCode as keyof typeof locationData];
      if (country) {
        const durationMs = Date.now() - startTime;

        await Logger.logApiAccess(
          request,
          '/api/location',
          'GET',
          statusCode,
          durationMs,
          organizationId
        );

        return NextResponse.json({ states: country.states });
      }

      const durationMs = Date.now() - startTime;

      await Logger.logActivity({
        organizationId,
        actorType: 'user',
        action: 'read',
        resourceType: 'location_states',
        eventType: 'states_not_found',
        eventCategory: 'reference_data',
        severity: 'info',
        title: 'States Not Found',
        description: `No states found for country: ${countryCode}`,
        context: { 
          countryCode,
          statesFound: false
        },
        ...Logger.getRequestInfo(request),
        durationMs
      });

      await Logger.logApiAccess(
        request,
        '/api/location',
        'GET',
        statusCode,
        durationMs,
        organizationId
      );

      return NextResponse.json({ states: [] });
    }

    // Log countries list request
    await Logger.logActivity({
      organizationId,
      actorType: 'user', // In production, determine from session
      action: 'read',
      resourceType: 'location_countries',
      eventType: 'countries_list_requested',
      eventCategory: 'reference_data',
      severity: 'info',
      title: 'Location Countries List Requested',
      description: 'Fetching supported countries with states',
      context: { 
        totalCountries: Object.keys(locationData).length,
        organizationId
      },
      ...Logger.getRequestInfo(request)
    });

    // Return list of all countries
    const countries = Object.entries(locationData).map(([code, data]) => ({
      code,
      name: data.name
    }));

    const durationMs = Date.now() - startTime;

    await Logger.logApiAccess(
      request,
      '/api/location',
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({ countries });
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Location API error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'location_fetch_error',
      errorMessage: error,
      component: 'location',
      operation: 'fetch_location_data',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/location',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({
      success: false,
      error: 'Failed to fetch location data'
    }, { status: 500 })
  }
} 