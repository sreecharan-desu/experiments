import { Controller, Get, Header } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CacheService } from '../cache/cache.service';
import { metricsText } from './metrics';

@Controller()
@ApiTags('Observability')
export class ObservabilityController {
  constructor(private readonly cache: CacheService) {}

  @Get('metrics')
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  metrics(): Promise<string> {
    return metricsText();
  }

  @Get('api/v1/cache/info')
  cacheInfo() {
    return this.cache.info();
  }
}
