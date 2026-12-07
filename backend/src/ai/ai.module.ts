import { Module } from '@nestjs/common';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard.js';

@Module({
    controllers: [AiController],
    providers: [AiService, OptionalJwtAuthGuard],
})
export class AiModule { }
