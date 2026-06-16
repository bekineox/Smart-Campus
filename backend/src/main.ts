import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as express from 'express';
import { join } from 'path';
import * as fs from 'fs';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Ensure uploads directory exists and serve it
  const uploadDir = join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
  }
  app.use('/uploads', express.static(uploadDir));

  // Swagger OpenAPI Configuration
  const config = new DocumentBuilder()
    .setTitle('Smart Campus API')
    .setDescription('The Smart Campus platform API documentation')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
    
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Enable CORS for frontend
  app.enableCors({
    origin: true, // Allow all origins
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // Allow all common methods
    credentials: true, // Allow cookies and authorization headers to be sent
    allowedHeaders: 'Content-Type, Accept, Authorization', // Explicitly allow necessary headers
  });

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
