-- DropIndex
DROP INDEX `PoProduct_name_orderDate_recipient_source_key` ON `PoProduct`;

-- AlterTable
ALTER TABLE `PoProduct` DROP COLUMN `recipient`;

-- CreateIndex
CREATE UNIQUE INDEX `PoProduct_name_orderDate_source_key` ON `PoProduct`(`name`, `orderDate`, `source`);

