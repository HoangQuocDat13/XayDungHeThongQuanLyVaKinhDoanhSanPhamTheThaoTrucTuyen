import { BadRequestException, Injectable } from "@nestjs/common";
import { rejects } from "assert";
import { v2 as cloudinary, UploadApiErrorResponse, UploadApiResponse } from 'cloudinary';
import { resolve } from "path";

@Injectable()
export class CloudinaryService {
    constructor() {
        const cloudName: string | undefined = process.env.CLOUDINARY_CLOUD_NAME;
        const apiKey: string | undefined = process.env.CLOUDINARY_API_KEY;
        const apiSecret: string | undefined = process.env.CLOUDINARY_API_SECRET;
        cloudinary.config({
            cloud_name: cloudName,
            api_key: apiKey,
            api_secret: apiSecret,
        });
    }
    //Ham tai file anh len cloud va tra ve url
    async taiAnhLenCloudinary(fileBuffer: Buffer, thuMucLuuTru: string): Promise<string> {
        if (!fileBuffer) {
            throw new BadRequestException('Không tìm thấy dữ liệu file ảnh để tải lên');
        }
        return new Promise<string>(function (resolve, reject) {
            const luongTaiLen = cloudinary.uploader.upload_stream(
                {
                    folder: thuMucLuuTru,
                    resource_type: 'image',
                },
                function (
                    error: UploadApiErrorResponse | undefined,
                    result: UploadApiResponse | undefined,
                ) {
                    if (error !== undefined) {
                        reject(new BadRequestException('Lỗi khi tải ảnh lên Cloudinary: ' + error.message));
                        return;
                    }
                    if (result === undefined || !result.secure_url) {
                        reject(new BadRequestException('Không nhận được đường dẫn ảnh từ Cloudinary'));
                        return;
                    }
                    resolve(result.secure_url);
                },
            );
            // Đẩy dữ liệu ảnh vào luồng upload
            luongTaiLen.end(fileBuffer);
        });
    }
    // 2. Hàm tách lấy public_id từ đường dẫn URL của Cloudinary
    layPublicIdTuUrl(duongDanAnh: string): string | null {
        // Kiểm tra xem đường dẫn có phải là ảnh của Cloudinary không
        if (
            duongDanAnh.includes('res.cloudinary.com') === false ||
            duongDanAnh.includes('/upload/') === false
        ) {
            return null;
        }
        // Cắt chuỗi tại vị trí '/upload/' để lấy phần phía sau
        // Ví dụ: "v1731500000/sportzone/avatars/ten_anh.jpg"
        const cacPhanSauUpload: string[] = duongDanAnh.split('/upload/');
        if (cacPhanSauUpload.length < 2) {
            return null;
        }
        const phanDuongDanPhiaSau: string = cacPhanSauUpload[1];
        const danhSachMuc: string[] = phanDuongDanPhiaSau.split('/');
        // Nếu mục đầu tiên là số phiên bản (bắt đầu bằng chữ 'v', ví dụ 'v1731500000') thì bỏ qua mục đó
        let viTriBatDau: number = 0;
        if (danhSachMuc.length > 0 && danhSachMuc[0].startsWith('v')) {
            viTriBatDau = 1;
        }
        const cacMucConLai: string[] = [];
        for (let i = viTriBatDau; i < danhSachMuc.length; i = i + 1) {
            cacMucConLai.push(danhSachMuc[i]);
        }
        // Ghép lại thành: "sportzone/avatars/ten_anh.jpg"
        const duongDanCoDuoiFile: string = cacMucConLai.join('/');
        // Bỏ phần đuôi mở rộng (.jpg, .png, .webp) ở cuối
        const viTriDauChamCuoi: number = duongDanCoDuoiFile.lastIndexOf('.');
        if (viTriDauChamCuoi === -1) {
            return duongDanCoDuoiFile;
        }
        const publicId: string = duongDanCoDuoiFile.substring(0, viTriDauChamCuoi);
        return publicId;
    }
    // 3. Hàm xóa file ảnh cũ trên Cloudinary dựa vào URL ảnh
    async xoaAnhTrenCloudinary(duongDanAnhCu: string | null | undefined): Promise<void> {
        if (duongDanAnhCu === undefined || duongDanAnhCu === null || duongDanAnhCu === '') {
            return;
        }
        const publicId: string | null = this.layPublicIdTuUrl(duongDanAnhCu);
        if (publicId === null) {
            // Nếu là ảnh Google (lh3.googleusercontent.com) hoặc link ngoài thì không cần xóa
            return;
        }
        try {
            await cloudinary.uploader.destroy(publicId);
        } catch (error) {
            // Ghi log nếu việc xóa ảnh cũ gặp sự cố mạng, không làm gián đoạn luồng chính của người dùng
            console.error('Không thể xóa ảnh cũ trên Cloudinary:', error);
        }
    }
}
