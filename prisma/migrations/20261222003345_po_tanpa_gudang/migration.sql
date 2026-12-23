-- DropForeignKey
ALTER TABLE `PoEntry` DROP FOREIGN KEY `PoEntry_warehouseId_fkey`;

-- DropForeignKey
ALTER TABLE `PoStock` DROP FOREIGN KEY `PoStock_productId_fkey`;

-- DropForeignKey
ALTER TABLE `PoStock` DROP FOREIGN KEY `PoStock_warehouseId_fkey`;

-- DropIndex
DROP INDEX `PoEntry_warehouseId_entryDate_idx` ON `PoEntry`;

-- DropIndex
DROP INDEX `PoProduct_name_orderDate_key` ON `PoProduct`;

-- AlterTable
ALTER TABLE `PoEntry` DROP COLUMN `warehouseId`;

-- AlterTable
ALTER TABLE `PoProduct` ADD COLUMN `recipient` VARCHAR(120) NOT NULL,
    ADD COLUMN `stockBags` INTEGER NOT NULL DEFAULT 0;

-- DropTable
DROP TABLE `PoStock`;

-- CreateIndex
CREATE INDEX `PoEntry_entryDate_idx` ON `PoEntry`(`entryDate`);

-- CreateIndex
CREATE UNIQUE INDEX `PoProduct_name_orderDate_recipient_key` ON `PoProduct`(`name`, `orderDate`, `recipient`);

