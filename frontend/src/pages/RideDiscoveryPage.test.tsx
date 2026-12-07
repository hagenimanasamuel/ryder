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
  originName: 'INES-Ruhengeri Campus',
  originLat: -1.4998,
  originLng: 29.6088,
  destinationName: 'Kigali Nyabugogo',
  destinationLat: -1.9397,
  destinationLng: 30.0445,
  pickupDescription: 'Main Gate',
  departureAt: '2026-12-10T08:00:00.000Z',
  totalSeats: 3,
  availableSeats: 2,
  pricePerSeatRwf: 3500,
  description: 'Direct morning ride',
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

  it('displays available journeys with verified badge and RWF pricing', async () => {
    vi.stubGlobal('fetch', mockApiFetch([SAMPLE_JOURNEY]));
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/INES-Ruhengeri Campus → Kigali Nyabugogo/)).toBeInTheDocument();
    expect(screen.getByText('Verified driver')).toBeInTheDocument();
    expect(screen.getByText('3,500 RWF')).toBeInTheDocument();
    expect(screen.getByText('Rwanda ride map')).toBeInTheDocument();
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
