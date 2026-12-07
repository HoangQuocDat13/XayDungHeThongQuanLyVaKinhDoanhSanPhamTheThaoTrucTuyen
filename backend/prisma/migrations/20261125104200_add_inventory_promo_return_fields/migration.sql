-- AlterTable
ALTER TABLE `khuyen_mai`
    ADD COLUMN `giaTriDonToiThieu` DECIMAL(12, 0) NULL,
    ADD COLUMN `giamToiDa` DECIMAL(12, 0) NULL,
    ADD COLUMN `soLuotToiDa` INTEGER NULL;

-- AlterTable
ALTER TABLE `yeu_cau_doi_tra`
    ADD COLUMN `daNhapLaiKho` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `soTienHoan` DECIMAL(12, 0) NULL;

-- CreateTable
CREATE TABLE `lich_su_ton_kho` (
    `id` VARCHAR(191) NOT NULL,
    `bienTheId` VARCHAR(191) NOT NULL,
    `loai` ENUM('NHAP_KHO', 'XUAT_BAN', 'HOAN_HUY', 'DOI_TRA', 'DIEU_CHINH') NOT NULL,
    `soLuongThayDoi` INTEGER NOT NULL,
    `tonSauKhiDoi` INTEGER NOT NULL,
    `donHangId` VARCHAR(191) NULL,
    `ghiChu` VARCHAR(191) NULL,
    `nhanVienId` VARCHAR(191) NULL,
    `thoiDiem` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `lich_su_ton_kho` ADD CONSTRAINT `lich_su_ton_kho_bienTheId_fkey` FOREIGN KEY (`bienTheId`) REFERENCES `bien_the_san_pham`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lich_su_ton_kho` ADD CONSTRAINT `lich_su_ton_kho_nhanVienId_fkey` FOREIGN KEY (`nhanVienId`) REFERENCES `nguoi_dung`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
