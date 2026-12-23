-- CreateTable
CREATE TABLE `PoProduct` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `supplier` VARCHAR(120) NULL,
    `bagWeightKg` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PoProduct_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PoStock` (
    `productId` INTEGER NOT NULL,
    `warehouseId` INTEGER NOT NULL,
    `bags` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`productId`, `warehouseId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PoEntry` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `type` ENUM('MASUK', 'KELUAR') NOT NULL,
    `poNumber` VARCHAR(40) NULL,
    `productId` INTEGER NOT NULL,
    `warehouseId` INTEGER NOT NULL,
    `bags` INTEGER NOT NULL,
    `party` VARCHAR(120) NOT NULL,
    `destination` VARCHAR(255) NULL,
    `entryDate` DATETIME(3) NOT NULL,
    `note` VARCHAR(255) NULL,
    `userId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PoEntry_warehouseId_entryDate_idx`(`warehouseId`, `entryDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PoStock` ADD CONSTRAINT `PoStock_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `PoProduct`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PoStock` ADD CONSTRAINT `PoStock_warehouseId_fkey` FOREIGN KEY (`warehouseId`) REFERENCES `Warehouse`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PoEntry` ADD CONSTRAINT `PoEntry_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `PoProduct`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PoEntry` ADD CONSTRAINT `PoEntry_warehouseId_fkey` FOREIGN KEY (`warehouseId`) REFERENCES `Warehouse`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PoEntry` ADD CONSTRAINT `PoEntry_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

