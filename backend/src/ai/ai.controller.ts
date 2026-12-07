import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AiService, type HoSoTheChatNguoiDung } from './ai.service.js';
import { AiChatRequestDto } from './dto/ai-chat.dto.js';
import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard.js';

@Controller('ai')
export class AiController {
    constructor(private readonly aiService: AiService) { }

    @Post('chat')
    @UseGuards(OptionalJwtAuthGuard)
    async chatTuVan(@Body() body: AiChatRequestDto, @Req() req: Request) {
        const user = (req as any).user;
        const hoSoNguoiDung: HoSoTheChatNguoiDung | null = user?.nguoiDung
            ? {
                hoTen: user.nguoiDung.hoTen ?? null,
                gioiTinh: user.nguoiDung.gioiTinh ?? null,
                chieuCao: user.nguoiDung.chieuCao ?? null,
                canNang: user.nguoiDung.canNang ?? null,
            }
            : null;

        return this.aiService.tuVanChat(body, hoSoNguoiDung);
    }
}
