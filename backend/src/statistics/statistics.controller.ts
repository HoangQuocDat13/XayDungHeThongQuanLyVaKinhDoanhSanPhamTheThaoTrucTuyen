import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { VaiTro } from '@prisma/client';
import { StatisticsService } from './statistics.service.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { Roles } from '../guards/roles.decorator.js';

@Controller('statistics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
export class StatisticsController {
    constructor(private readonly statisticsService: StatisticsService) { }

    // Lấy dữ liệu thống kê tổng hợp: GET /statistics?days=7 (hoặc 30, 90)
    @Get()
    async layThongKeTongHop(@Query('days') days?: string) {
        let soNgay: number = 7;
        if (days !== undefined) {
            soNgay = Number(days);
        }
        const ketQua = await this.statisticsService.layThongKeTongHop(soNgay);
        return ketQua;
    }
}