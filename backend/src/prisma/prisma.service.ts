import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    constructor() {
        const dbUrl: string | undefined = process.env.DATABASE_URL;
        if (dbUrl === undefined || dbUrl === '') {
            throw new Error('Chưa cấu hình biến môi trường DATABASE_URL trong file .env');
        }
        const parsed = new URL(dbUrl);
        const sslParam =
            parsed.searchParams.get('ssl-mode') ||
            parsed.searchParams.get('sslmode') ||
            parsed.searchParams.get('ssl') ||
            '';
        const canBatSsl =
            sslParam !== '' &&
            sslParam.toLowerCase() !== 'false' &&
            sslParam.toLowerCase() !== 'disabled';

        const adapter = new PrismaMariaDb({
            host: parsed.hostname,
            port: parsed.port ? Number(parsed.port) : 3306,
            user: decodeURIComponent(parsed.username),
            password: decodeURIComponent(parsed.password),
            database: parsed.pathname.replace(/^\//, ''),
            allowPublicKeyRetrieval: true,
            ...(canBatSsl ? { ssl: { rejectUnauthorized: false } } : {}),
        });
        // Truyền adapter vào PrismaClient
        super({
            adapter: adapter,
        });
    }
    async onModuleInit(): Promise<void> {
        await this.$connect();
    }
    async onModuleDestroy(): Promise<void> {
        await this.$disconnect();
    }
}
