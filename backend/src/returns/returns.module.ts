import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module.js';
import { ReturnsController } from './returns.controller.js';
import { ReturnsService } from './returns.service.js';
import { ReturnsAdminService } from './returns-admin.service.js';
import { ReturnsGhnService } from './returns-ghn.service.js';

@Module({
    imports: [OrdersModule],
    controllers: [ReturnsController],
    providers: [ReturnsService, ReturnsAdminService, ReturnsGhnService],
    exports: [ReturnsService, ReturnsAdminService, ReturnsGhnService],
})
export class ReturnsModule { }
