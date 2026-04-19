import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  // ─── Swagger / OpenAPI ───────────────────────────────────────────────────
  const config = new DocumentBuilder()
    .setTitle('🏠 Rwanda Housing Platform API')
    .setDescription(
      `
## Overview
A professional REST API for renting and buying houses in Rwanda.

### Key Features
- 🔐 JWT Authentication (phone or email)
- 🏪 Seller verification via National ID + admin review
- 🏠 Property listings with minimum 7 images
- 📍 GPS-based geospatial search (OpenStreetMap — free)
- 💰 Integrated payments via Itecpay (listing fee & booking fee)
- 📲 WhatsApp notifications on key events
- 🌍 Bilingual responses (English & Kinyarwanda)
- 🔒 Role-based access: user | seller | admin

### Authentication
Use the **Authorize** button (top right) and enter:
\`\`\`
Bearer <your_jwt_token>
\`\`\`
Get a token from \`POST /auth/login\` or \`POST /auth/register\`.

### Roles
| Role | Description |
|------|-------------|
| \`user\` | Browse & book properties |
| \`seller\` | Create & manage listings |
| \`admin\` | Full platform control |
      `,
    )
    .setVersion('1.0.0')
    .setContact('Rwanda Housing Support', 'https://rwandahousing.rw', 'support@rwandahousing.rw')
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter your JWT token. Get it from /auth/login or /auth/register.',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Auth', 'Register and login endpoints')
    .addTag('Seller', 'Apply to become a seller and check application status')
    .addTag('Admin', 'Admin-only: review sellers, view all data')
    .addTag('Properties', 'Create, search, and manage property listings')
    .addTag('Bookings', 'Book properties and view booking history')
    .addTag('Payments', 'Listing fee and booking fee payments via Itecpay')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
    },
    customSiteTitle: 'Rwanda Housing API Docs',
    customfavIcon: 'https://cdn-icons-png.flaticon.com/32/1040/1040993.png',
    customCss: `
      .swagger-ui .topbar { background: #1a1a2e; }
      .swagger-ui .topbar .link { display: none; }
      .swagger-ui .info .title { color: #16213e; }
      .swagger-ui .btn.authorize { background: #0f3460; border-color: #0f3460; color: #fff; }
      .swagger-ui .btn.authorize svg { fill: #fff; }
    `,
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🏠 Rwanda Housing API  → http://localhost:${port}/api/v1`);
  console.log(`📚 Swagger UI          → http://localhost:${port}/api/docs`);
  console.log(`📄 OpenAPI JSON        → http://localhost:${port}/api/docs-json`);
}
bootstrap();
