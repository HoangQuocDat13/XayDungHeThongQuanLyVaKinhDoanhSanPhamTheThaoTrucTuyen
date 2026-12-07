import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    IsArray,
    IsIn,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    ValidateNested,
} from 'class-validator';

export class AiChatMessageDto {
    @IsIn(['user', 'assistant'])
    role!: 'user' | 'assistant';

    @IsString()
    @IsNotEmpty()
    @MaxLength(2000)
    content!: string;
}

export class AiChatRequestDto {
    @IsString()
    @IsNotEmpty({ message: 'Vui lòng nhập nội dung cần tư vấn.' })
    @MaxLength(1000, { message: 'Câu hỏi không được vượt quá 1000 ký tự.' })
    tinNhan!: string;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(12)
    @ValidateNested({ each: true })
    @Type(() => AiChatMessageDto)
    lichSu?: AiChatMessageDto[];
}
