-- AlterTable
ALTER TABLE `visits` ADD COLUMN `latitude` DOUBLE NULL,
    ADD COLUMN `locationAccuracy` DOUBLE NULL,
    ADD COLUMN `longitude` DOUBLE NULL;
