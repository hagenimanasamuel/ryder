import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext.tsx';
import { RealtimeProvider } from '../context/RealtimeContext.tsx';
import { MessageThreadPanel } from './MessageThreadPanel.tsx';

describe('MessageThreadPanel and Understand button', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders incoming message and translates it when clicking Understand', async () => {
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/auth/me')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            ok: true,
            data: {
              user: {
                id: 'u-driver',
                email: 'driver@ryder.rw',
                fullName: 'Jean Driver',
                role: 'DRIVER',
                status: 'ACTIVE',
                preferredLocale: 'en',
              },
            },
          }),
        };
      }
      if (url.includes('/messages/unread-count')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ ok: true, data: { unreadCount: 0 } }),
        };
      }
      if (url.includes('/messages/thread')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            ok: true,
            data: {
              messages: [
                {
                  id: 'msg-1',
                  journeyId: 'jrn-1',
                  bookingId: null,
                  senderId: 'u-pass',
                  recipientId: 'u-driver',
                  body: 'Muraho, ndi ku irembo',
                  sourceLocale: 'rw',
                  readAt: null,
                  createdAt: '2026-12-09T08:00:00.000Z',
                  sender: { id: 'u-pass', fullName: 'Amina', preferredLocale: 'rw', role: 'PASSENGER' },
                  recipient: { id: 'u-driver', fullName: 'Jean Driver', preferredLocale: 'en', role: 'DRIVER' },
                  journey: { id: 'jrn-1', originName: 'Musanze', destinationName: 'Kigali', areaName: 'Musanze Sub' },
                },
              ],
            },
          }),
        };
      }
      if (url.includes('/messages/msg-1/understand')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            ok: true,
            data: {
              translation: {
                messageId: 'msg-1',
                originalText: 'Muraho, ndi ku irembo',
                sourceLocale: 'rw',
                targetLocale: 'en',
                translatedText: 'Hello, how are you? I am at the main gate.',
                provider: 'built-in',
              },
            },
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

    vi.stubGlobal('fetch', mockFetch);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <RealtimeProvider>
            <MessageThreadPanel journeyId="jrn-1" peerUserId="u-pass" peerName="Amina" />
          </RealtimeProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Muraho, ndi ku irembo')).toBeInTheDocument();
    expect(screen.queryByText('Live updates active')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Understand' }));
    expect(
      await screen.findByText(/Hello, how are you\? I am at the main gate\./)
    ).toBeInTheDocument();
  });
});
