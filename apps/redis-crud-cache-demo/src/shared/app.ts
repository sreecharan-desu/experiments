import { ValidationPipe, type Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { AppConfig } from './config';
import { httpDuration, httpRequests } from './observability/metrics';

export async function createApp(
  rootModule: Type,
  config: AppConfig,
  options: {
    shutdownHooks?: boolean;
    swaggerTags?: string[];
    publicUrl?: string;
  } = {},
): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    rootModule,
    new FastifyAdapter({
      logger: config.isProduction ? { level: config.logLevel } : false,
      trustProxy: config.http.trustProxy,
      bodyLimit: config.http.bodyLimitBytes,
      requestIdHeader: 'x-request-id',
    }),
  );

  await app.register(helmet, { contentSecurityPolicy: false });
  if (config.http.rateLimitEnabled) {
    await app.register(rateLimit, {
      max: config.http.rateLimitMax,
      timeWindow: config.http.rateLimitWindowMs,
    });
  }

  app.enableCors({
    origin: config.http.corsOrigins.includes('*')
      ? '*'
      : config.http.corsOrigins,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  if (options.shutdownHooks !== false) app.enableShutdownHooks();

  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onRequest', (request, reply, done) => {
    reply.header('x-request-id', request.id);
    done();
  });
  fastify.addHook('onResponse', (request, reply, done) => {
    const route = request.routeOptions?.url ?? 'unmatched';
    const labels = {
      method: request.method,
      route,
      status: String(reply.statusCode),
    };
    httpRequests.inc(labels);
    httpDuration.observe(labels, reply.elapsedTime / 1000);
    done();
  });

  const swaggerTags = options.swaggerTags ?? ['Products', 'Categories'];

  if (process.env.SWAGGER_ENABLED !== 'false') {
    const swaggerBuilder = new DocumentBuilder()
      .setTitle('Redis Cache-Aside CRUD Demo')
      .setDescription(
        'Production-style cache-aside CRUD API. Vendor writes require a signed-in session.',
      )
      .setVersion('1.0.0')
    .addServer(options.publicUrl ?? '/')
      .addBearerAuth();
    for (const tag of swaggerTags) swaggerBuilder.addTag(tag);
    const swaggerConfig = swaggerBuilder.build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
      jsonDocumentUrl: 'api/docs-json',
    });
  }

  return app;
}
