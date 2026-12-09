import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import i18n from '../i18n/index.ts';
import App from '../App.tsx';

const SAMPLE_LOCATIONS = [
  {
    id: 'loc-ines',
    name: 'INES-Ruhengeri Campus',
    slug: 'ines-ruhengeri',
    district: 'Musanze',
    category: 'CAMPUS',
    latitude: -1.4998,
    longitude: 29.6088,
    isDefaultReference: true,
  },
  {
    id: 'loc-kigali',
    name: 'Kigali Nyabugogo',
    slug: 'kigali-nyabugogo',
    district: 'Kigali',
    category: 'PICKUP_POINT',
    latitude: -1.9397,
    longitude: 30.0445,
    isDefaultReference: false,
  },
];

const SAMPLE_JOURNEY = {
  id: 'jrn-1',
  driverProfileId: 'dp-1',
  vehicleId: 'veh-1',
  originLocationId: 'loc-ines',
  destinationLocationId: 'loc-kigali',
  areaName: 'Musanze Sub',
  originName: 'INES-Ruhengeri Campus',
  originLat: -1.4998,
  originLng: 29.6088,
  destinationName: 'Kigali Nyabugogo',
  destinationLat: -1.9397,
  destinationLng: 30.0445,
  pickupDescription: null,
  pickupRadiusKm: 6,
  isFlexibleDeparture: true,
  departureAt: null,
  totalSeats: 3,
  availableSeats: 2,
  pricePerSeatRwf: 3500,
  description: 'Flexible departure within Musanze Sub',
  status: 'SCHEDULED',
  cancelledReason: null,
  driverProfile: {
    id: 'dp-1',
    userId: 'u-driver',
    verificationStatus: 'VERIFIED',
    languagesSpoken: ['en', 'rw'],
    bio: null,
    user: {
      id: 'u-driver',
      fullName: 'Jean Bosco',
      phone: '+250788000001',
    },
  },
  vehicle: {
    id: 'veh-1',
    make: 'Toyota',
    model: 'Corolla',
    year: 2018,
    color: 'Silver',
    plateNumber: 'RAE 123 A',
    seatCapacity: 4,
  },
};

function mockApiFetch(journeys: unknown[]) {
  return vi.fn().mockImplementation(async (url: string) => {
    if (url.includes('router.project-osrm.org')) {
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          routes: [
            {
              distance: 94200,
              duration: 5400,
              geometry: {
                coordinates: [
                  [29.6088, -1.4998],
                  [29.8, -1.7],
                  [30.0445, -1.9397],
                ],
              },
            },
          ],
        }),
      };
    }
    if (url.includes('/auth/me')) {
      return {
        ok: false,
        status: 401,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Auth required' } }),
      };
    }
    if (url.includes('/locations')) {
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ ok: true, data: { locations: SAMPLE_LOCATIONS } }),
      };
    }
    if (url.includes('/journeys')) {
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          ok: true,
          data: { journeys },
          meta: { total: journeys.length, page: 1, limit: 20 },
        }),
      };
    }
    return {
      ok: false,
      status: 404,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ ok: false, error: { code: 'NOT_FOUND', message: 'Not found' } }),
    };
  });
}

describe('RideDiscoveryPage and protected routes', () => {
  afterEach(async () => {
    cleanup();
    vi.unstubAllGlobals();
    await i18n.changeLanguage('en');
  });

  it('displays flexible area journeys with Verified badge, pickup radius, and fullscreen Map controls', async () => {
    vi.stubGlobal('fetch', mockApiFetch([SAMPLE_JOURNEY]));
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Musanze Sub → Kigali Nyabugogo/)).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('Flexible departure')).toBeInTheDocument();
    expect(screen.getByText('Pickup range: 6 km radius')).toBeInTheDocument();
    expect(screen.getByText('3,500 RWF')).toBeInTheDocument();
    expect(screen.getByText('Map')).toBeInTheDocument();
    expect(screen.getByText('Satellite')).toBeInTheDocument();
    expect(document.querySelector('.leaflet-container')?.parentElement).toHaveClass('h-[360px]');
    expect(document.querySelector('.leaflet-container')?.parentElement).not.toHaveClass('flex-1');

    await user.click(screen.getByRole('button', { name: 'Fullscreen' }));
    expect(await screen.findByRole('button', { name: 'Exit fullscreen' })).toBeInTheDocument();
    expect(screen.getAllByText('1 ride available').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Map')).toBeInTheDocument();
  });

  it('hides verification badge when driver is not verified on public listing', async () => {
    const unverifiedJourney = {
      ...SAMPLE_JOURNEY,
      id: 'jrn-2',
      driverProfile: {
        ...SAMPLE_JOURNEY.driverProfile,
        verificationStatus: 'PENDING',
      },
    };
    vi.stubGlobal('fetch', mockApiFetch([unverifiedJourney]));
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Musanze Sub → Kigali Nyabugogo/)).toBeInTheDocument();
    expect(screen.queryByText('Verification pending')).not.toBeInTheDocument();
    expect(screen.queryByText('Verified')).not.toBeInTheDocument();
  });

  it('displays empty state when no journeys match and handles geolocation denial gracefully', async () => {
    vi.stubGlobal('fetch', mockApiFetch([]));
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_ok: unknown, err: () => void) => err(),
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('No rides match your filters')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Use my location/i }));
    await waitFor(() => {
      expect(
        screen.getByText('Location access was declined. Select your pickup area manually.')
      ).toBeInTheDocument();
    });
  });

  it('redirects unauthenticated users from /driver to /login', async () => {
    vi.stubGlobal('fetch', mockApiFetch([]));
    render(
      <MemoryRouter initialEntries={['/driver']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Log in to Ryder')).toBeInTheDocument();
  });
});
