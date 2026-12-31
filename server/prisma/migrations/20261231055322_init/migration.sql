-- CreateTable
CREATE TABLE `executives` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `employeeCode` VARCHAR(191) NULL,
    `region` VARCHAR(191) NULL,
    `joinedOn` VARCHAR(191) NULL,

    UNIQUE INDEX `executives_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customers` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `address` VARCHAR(191) NOT NULL,
    `area` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `propertyType` VARCHAR(191) NOT NULL,
    `requirement` VARCHAR(191) NOT NULL,
    `estimatedSqft` INTEGER NOT NULL,
    `quoteAmount` INTEGER NULL,
    `status` VARCHAR(191) NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `scheduledAt` DATETIME(3) NOT NULL,
    `notes` TEXT NULL,
    `lastVisitAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `assignedTo` VARCHAR(191) NOT NULL,

    INDEX `customers_assignedTo_idx`(`assignedTo`),
    INDEX `customers_scheduledAt_idx`(`scheduledAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visits` (
    `id` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NOT NULL,
    `executiveId` VARCHAR(191) NOT NULL,
    `outcome` VARCHAR(191) NOT NULL,
    `notes` TEXT NULL,
    `durationMinutes` INTEGER NOT NULL,
    `checkedInAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `visits_customerId_idx`(`customerId`),
    INDEX `visits_checkedInAt_idx`(`checkedInAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `customers` ADD CONSTRAINT `customers_assignedTo_fkey` FOREIGN KEY (`assignedTo`) REFERENCES `executives`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visits` ADD CONSTRAINT `visits_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visits` ADD CONSTRAINT `visits_executiveId_fkey` FOREIGN KEY (`executiveId`) REFERENCES `executives`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
