import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller.js';
import { OrdersIntegrationsController } from './orders-integrations.controller.js';
import { OrdersService } from './orders.service.js';
import { OrdersLifecycleService } from './orders-lifecycle.service.js';
import { OrdersVnpayService } from './orders-vnpay.service.js';
import { OrdersGhnService } from './orders-ghn.service.js';
import { OrdersAdminService } from './orders-admin.service.js';
import { GhnService } from './ghn.service.js';
import { VnpayService } from './vnpay.service.js';

@Module({
    controllers: [OrdersController, OrdersIntegrationsController],
    providers: [
        OrdersService,
        OrdersLifecycleService,
        OrdersVnpayService,
        OrdersGhnService,
        OrdersAdminService,
        GhnService,
        VnpayService,
    ],
    exports: [
        OrdersService,
        OrdersLifecycleService,
        OrdersVnpayService,
        OrdersGhnService,
        OrdersAdminService,
        GhnService,
        VnpayService,
    ],
})
export class OrdersModule { }
