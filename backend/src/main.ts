import 'dotenv/config'
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  //Bat Cors de frontend co the goi API
  app.enableCors({
    //origin: ['http://localhost:3000']
  });

  //Bat ValidationPipe de tu dong kiem tra du lieu dau vao theo cac file DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,//Tu dong loai bo cac truong thua khong khai bao trong DTO
      forbidNonWhitelisted: true,//Bao loi neu client co tinh gui truong la len 
      transform: true,//Tu dong chuyen doi kieu du lieu
    }),
  );
  const port: string | number = process.env.PORT || 3000
  await app.listen(port);
  console.log('Server đang chạy tại cổng: ' + port);
}
await bootstrap();
