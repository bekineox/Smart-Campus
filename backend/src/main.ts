import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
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
  app.enableCors();

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
