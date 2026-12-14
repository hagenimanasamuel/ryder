import { Get, JsonController, Param } from 'routing-controllers';
import { reviewsService } from './reviews.service.js';

@JsonController('/drivers')
export class ReviewsController {
  /** Public: the ride details page shows the driver's rating and comments. */
  @Get('/:driverProfileId/reviews')
  async list(@Param('driverProfileId') driverProfileId: string) {
    return reviewsService.listForDriver(driverProfileId);
  }
}
