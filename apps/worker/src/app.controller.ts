import { Controller, Get } from '@nestjs/common';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS Dependency Injection requires the runtime class.
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth(): {
    status: 'ok';
    service: 'worker';
    timestamp: string;
  } {
    return {
      status: 'ok',
      service: 'worker',
      timestamp: new Date().toISOString(),
    };
  }
}
