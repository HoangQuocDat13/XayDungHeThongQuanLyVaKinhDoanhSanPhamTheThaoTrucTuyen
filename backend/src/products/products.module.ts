import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { ProductVariantsService } from './product-variants.service.js';

@Module({
    controllers: [ProductsController],
    providers: [ProductsService, ProductVariantsService],
    exports: [ProductsService, ProductVariantsService],
})
export class ProductsModule { }