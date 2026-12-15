import { AuthController } from './auth/auth.controller.js';
import { ProfileController } from './auth/profile.controller.js';
import { HealthController } from './health/health.controller.js';
import { LocationsController } from './locations/locations.controller.js';
import { JourneysController, DriverJourneysController } from './journeys/journeys.controller.js';
import { BookingsController, DriverBookingsController } from './bookings/bookings.controller.js';
import { DriversController } from './drivers/drivers.controller.js';
import { MessagesController } from './messages/messages.controller.js';
import { ReportsController } from './reports/reports.controller.js';
import { WalletController } from './wallet/wallet.controller.js';
import { AdminController } from './admin/admin.controller.js';
import { EventsController } from './events/events.controller.js';
import { WebhooksController } from './webhooks/webhooks.controller.js';
import { ReviewsController } from './reviews/reviews.controller.js';
import { RideRequestsController } from './ride-requests/ride-requests.controller.js';

export const controllers = {
  AuthController,
  ProfileController,
  HealthController,
  LocationsController,
  JourneysController,
  DriverJourneysController,
  BookingsController,
  DriverBookingsController,
  DriversController,
  MessagesController,
  ReportsController,
  WalletController,
  AdminController,
  EventsController,
  WebhooksController,
  ReviewsController,
  RideRequestsController,
};
