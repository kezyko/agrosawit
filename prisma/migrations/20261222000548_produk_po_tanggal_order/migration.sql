-- DropIndex
DROP INDEX `PoProduct_code_key` ON `PoProduct`;

-- AlterTable
ALTER TABLE `PoProduct` DROP COLUMN `bagWeightKg`,
    DROP COLUMN `code`,
    DROP COLUMN `supplier`,
    ADD COLUMN `orderDate` DATE NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `PoProduct_name_orderDate_key` ON `PoProduct`(`name`, `orderDate`);

