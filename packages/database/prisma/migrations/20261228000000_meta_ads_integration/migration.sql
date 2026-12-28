-- CreateTable
CREATE TABLE `meta_oauth_states` (
    `id` VARCHAR(191) NOT NULL,
    `state_hash` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `consumed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `meta_oauth_states_state_hash_key`(`state_hash`),
    INDEX `meta_oauth_states_user_id_idx`(`user_id`),
    INDEX `meta_oauth_states_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meta_ad_connections` (
    `id` VARCHAR(191) NOT NULL,
    `ad_account_id` VARCHAR(191) NOT NULL,
    `ad_account_name` VARCHAR(191) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `timezone_name` VARCHAR(191) NULL,
    `encrypted_access_token` TEXT NOT NULL,
    `token_iv` VARCHAR(191) NOT NULL,
    `token_tag` VARCHAR(191) NOT NULL,
    `token_expires_at` DATETIME(3) NULL,
    `scopes` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'CONNECTED',
    `last_synced_at` DATETIME(3) NULL,
    `last_sync_error` TEXT NULL,
    `connected_by_user_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `meta_ad_connections_ad_account_id_key`(`ad_account_id`),
    INDEX `meta_ad_connections_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `meta_campaign_metrics` (
    `id` VARCHAR(191) NOT NULL,
    `connection_id` VARCHAR(191) NOT NULL,
    `meta_campaign_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `objective` VARCHAR(191) NULL,
    `daily_budget` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `lifetime_budget` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `spend` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `clicks` INTEGER NOT NULL DEFAULT 0,
    `reach` INTEGER NOT NULL DEFAULT 0,
    `leads_count` INTEGER NOT NULL DEFAULT 0,
    `cpc` DECIMAL(12, 4) NOT NULL DEFAULT 0.0000,
    `ctr` DECIMAL(8, 4) NOT NULL DEFAULT 0.0000,
    `date_preset` VARCHAR(191) NOT NULL DEFAULT 'last_30d',
    `date_start` VARCHAR(191) NULL,
    `date_stop` VARCHAR(191) NULL,
    `synced_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `meta_campaign_metrics_status_idx`(`status`),
    UNIQUE INDEX `meta_campaign_metrics_connection_id_meta_campaign_id_key`(`connection_id`, `meta_campaign_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `meta_campaign_metrics` ADD CONSTRAINT `meta_campaign_metrics_connection_id_fkey` FOREIGN KEY (`connection_id`) REFERENCES `meta_ad_connections`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
