-- CreateTable
CREATE TABLE `AccessRole` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(60) NOT NULL,
    `isAdmin` BOOLEAN NOT NULL DEFAULT false,
    `ownWarehouse` BOOLEAN NOT NULL DEFAULT false,
    `permissions` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `AccessRole_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Peran lama dipindahkan dengan kemampuan yang sama
INSERT INTO `AccessRole` (`id`, `name`, `isAdmin`, `ownWarehouse`, `permissions`) VALUES
  (1, 'Super Admin', true, false, ''),
  (2, 'Auditor / Finance', false, false, 'stok.lihat,stok.tambah,mutasi.lihat,opname.lihat,opname.tambah,opname.verifikasi,stok-po.lihat,stok-po.tambah,setoran.lihat,setoran.tambah,setoran.verifikasi,target.lihat,target.verifikasi,peringkat.lihat,peringkat.tambah'),
  (3, 'Pengelola Gudang', false, true, 'stok.lihat,stok.tambah,mutasi.lihat,opname.lihat,opname.tambah,setoran.lihat,setoran.tambah,target.lihat');

-- AlterTable
ALTER TABLE `User` ADD COLUMN `roleId` INTEGER NULL;
UPDATE `User` SET `roleId` = CASE `role` WHEN 'SUPER_ADMIN' THEN 1 WHEN 'AUDITOR' THEN 2 ELSE 3 END;
ALTER TABLE `User` DROP COLUMN `role`;

-- CreateIndex
CREATE INDEX `User_roleId_idx` ON `User`(`roleId`);

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `AccessRole`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
