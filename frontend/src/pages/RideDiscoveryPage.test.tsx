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
  acceptsEnRoutePickups: false,
  currentLat: null,
  currentLng: null,
  currentLocationName: null,
  locationUpdatedAt: null,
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

  it('displays AmigoExpress-style ride listings without a map and supports left-side filters', async () => {
    const unverifiedCheap = {
      ...SAMPLE_JOURNEY,
      id: 'jrn-2',
      pricePerSeatRwf: 2000,
      driverProfile: {
        ...SAMPLE_JOURNEY.driverProfile,
        verificationStatus: 'PENDING',
        user: { ...SAMPLE_JOURNEY.driverProfile.user, fullName: 'Eric Mugisha' },
      },
    };
    vi.stubGlobal('fetch', mockApiFetch([SAMPLE_JOURNEY, unverifiedCheap]));
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/search']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Jean')).toBeInTheDocument();
    expect(screen.getByText('Eric')).toBeInTheDocument();
    expect(screen.queryByText('Jean Bosco')).not.toBeInTheDocument();
    expect(screen.getByText('Flexible departures')).toBeInTheDocument();
    expect(screen.getAllByText('Pickup range: 6 km radius')).toHaveLength(2);
    expect(screen.getByText('3,500 RWF')).toBeInTheDocument();
    expect(document.querySelector('.leaflet-container')).toBeNull();

    await user.click(screen.getByLabelText('Verified drivers only'));
    expect(screen.getByText('Jean')).toBeInTheDocument();
    expect(screen.queryByText('Eric')).not.toBeInTheDocument();
  });

  it('filters immediately when selecting an origin or date using custom dropdown and calendar without clicking Search', async () => {
    const fetchMock = mockApiFetch([SAMPLE_JOURNEY]);
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/search']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Jean')).toBeInTheDocument();
    const initialJourneyCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).includes('/journeys')
    ).length;

    await user.click(screen.getByRole('button', { name: 'Area / Origin' }));
    await user.click(screen.getByRole('option', { name: /INES-Ruhengeri Campus/ }));

    await waitFor(() => {
      const journeyCalls = fetchMock.mock.calls.filter(([u]) =>
        String(u).includes('/journeys')
      );
      expect(journeyCalls.length).toBeGreaterThan(initialJourneyCalls);
      expect(String(journeyCalls[journeyCalls.length - 1][0])).toContain(
        'originLocationId=loc-ines'
      );
    });

    await user.click(screen.getByRole('button', { name: 'Date (optional)' }));
    await user.click(screen.getByRole('button', { name: 'Today' }));

    await waitFor(() => {
      const journeyCalls = fetchMock.mock.calls.filter(([u]) =>
        String(u).includes('/journeys')
      );
      expect(String(journeyCalls[journeyCalls.length - 1][0])).toContain('date=');
    });
  });

  it('renders the black three-body loader while journeys are loading', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        () =>
          new Promise(() => {
            /* keep pending to inspect loading state */
          })
      )
    );
    render(
      <MemoryRouter initialEntries={['/search']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('status', { name: 'Loading available rides...' })).toBeInTheDocument();
    expect(document.querySelector('.three-body')).toBeInTheDocument();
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
      <MemoryRouter initialEntries={['/search']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Musanze Sub')).toBeInTheDocument();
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
      <MemoryRouter initialEntries={['/search']}>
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
