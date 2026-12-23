-- DropIndex
DROP INDEX `PoProduct_name_orderDate_recipient_key` ON `PoProduct`;

-- AlterTable
ALTER TABLE `PoProduct` ADD COLUMN `source` VARCHAR(60) NOT NULL DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX `PoProduct_name_orderDate_recipient_source_key` ON `PoProduct`(`name`, `orderDate`, `recipient`, `source`);

