import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { CloudinaryModule } from './cloudinary/cloudinary.module.js';
import { SportsModule } from './sports/sports.module.js';
import { BrandsModule } from './brands/brands.module.js';
import { ProductsModule } from './products/products.module.js';
import { PromotionsModule } from './promotions/promotions.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { ReturnsModule } from './returns/returns.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { NewsModule } from './news/news.module.js';
import { StatisticsModule } from './statistics/statistics.module.js';
import { CartModule } from './cart/cart.module.js';
import { AiModule } from './ai/ai.module.js';
import { InventoryModule } from './inventory/inventory.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true, }),
    PrismaModule,
    CloudinaryModule,
    AuthModule,
    UsersModule,
    SportsModule,
    BrandsModule,
    ProductsModule,
    PromotionsModule,
    CartModule,
    OrdersModule,
    ReturnsModule,
    ReviewsModule,
    NewsModule,
    StatisticsModule,
    AiModule,
    InventoryModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
