import { Get, JsonController } from 'routing-controllers';
import { locationsRepository } from './locations.repository.js';

@JsonController('/locations')
export class LocationsController {
  @Get('/')
  async list() {
    const locations = await locationsRepository.listAll();
    return { locations };
  }
}
