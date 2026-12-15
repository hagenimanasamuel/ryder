import { Get, JsonController } from 'routing-controllers';
import { healthService } from './health.service.js';

@JsonController('/health')
export class HealthController {
  @Get('/')
  getStatus() {
    return healthService.getStatus();
  }

  @Get('/ready')
  getReadiness() {
    return healthService.getReadiness();
  }
}
