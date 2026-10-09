import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getRoot() {
    return { name: 'Vastra API', status: 'ok' };
  }

  // Public, lightweight health endpoint for load balancers/uptime checks.
  // Database readiness is intentionally kept separate so an infrastructure
  // probe does not expose database details.
  @Get('health')
  health() {
    return { status: 'ok', service: 'vastra-api' };
  }
}
