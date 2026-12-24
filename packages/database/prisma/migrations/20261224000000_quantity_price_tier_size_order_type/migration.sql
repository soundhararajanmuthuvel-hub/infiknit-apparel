-- AlterTable
ALTER TABLE `quantity_price_tiers`
  ADD COLUMN `order_type` ENUM('SAMPLE', 'BULK') NOT NULL DEFAULT 'BULK',
  ADD COLUMN `size` VARCHAR(191) NOT NULL DEFAULT 'S-XL';

-- Backfill order_type accurately for existing rows
UPDATE `quantity_price_tiers`
SET `order_type` = 'SAMPLE'
WHERE `min_quantity` = 50;
