-- CreateTable
CREATE TABLE "materials" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "banners" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "image_url" TEXT NOT NULL,
    "storage_path" TEXT NOT NULL,
    "alt_text" TEXT NOT NULL,
    "button_label" TEXT,
    "button_link" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "lead_statuses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#6B7280',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "enquiries" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reference_number" TEXT NOT NULL,
    "customer_type" TEXT NOT NULL CHECK ("customer_type" IN ('B2B', 'B2C')),
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "business_name" TEXT,
    "customisation_details" TEXT,
    "preferences" TEXT,
    "message" TEXT NOT NULL,
    "status_id" TEXT NOT NULL,
    "assigned_admin_id" TEXT,
    "follow_up_date" DATETIME,
    "source_page" TEXT,
    "consent_given" BOOLEAN NOT NULL DEFAULT false,
    "consent_timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "privacy_policy_version" TEXT NOT NULL DEFAULT '1.0',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "enquiries_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "lead_statuses" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "enquiries_assigned_admin_id_fkey" FOREIGN KEY ("assigned_admin_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "enquiry_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "enquiry_id" TEXT NOT NULL,
    "product_id" TEXT,
    "product_title_snapshot" TEXT NOT NULL,
    "product_slug_snapshot" TEXT,
    "quantity" INTEGER,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "enquiry_items_enquiry_id_fkey" FOREIGN KEY ("enquiry_id") REFERENCES "enquiries" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enquiry_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "enquiry_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "enquiry_id" TEXT NOT NULL,
    "admin_id" TEXT,
    "action" TEXT NOT NULL,
    "old_value" TEXT,
    "new_value" TEXT,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "enquiry_history_enquiry_id_fkey" FOREIGN KEY ("enquiry_id") REFERENCES "enquiries" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enquiry_history_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineProductsTableToIncludeMaterialId
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "catalogue_type" TEXT NOT NULL,
    "category_id" TEXT,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "fabric_composition" TEXT NOT NULL,
    "gsm" INTEGER NOT NULL,
    "base_price" DECIMAL NOT NULL,
    "material_id" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_categories" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "products_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_products" ("base_price", "catalogue_type", "category_id", "created_at", "description", "fabric_composition", "gsm", "id", "is_published", "slug", "title", "updated_at") SELECT "base_price", "catalogue_type", "category_id", "created_at", "description", "fabric_composition", "gsm", "id", "is_published", "slug", "title", "updated_at" FROM "products";
DROP TABLE "products";
ALTER TABLE "new_products" RENAME TO "products";
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");
CREATE INDEX "products_catalogue_type_idx" ON "products"("catalogue_type");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "materials_name_key" ON "materials"("name");

-- CreateIndex
CREATE INDEX "banners_is_enabled_display_order_idx" ON "banners"("is_enabled", "display_order");

-- CreateIndex
CREATE INDEX "banners_is_deleted_idx" ON "banners"("is_deleted");

-- CreateIndex
CREATE UNIQUE INDEX "lead_statuses_name_key" ON "lead_statuses"("name");

-- CreateIndex
CREATE UNIQUE INDEX "lead_statuses_slug_key" ON "lead_statuses"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "enquiries_reference_number_key" ON "enquiries"("reference_number");

-- CreateIndex
CREATE INDEX "enquiries_customer_type_status_id_idx" ON "enquiries"("customer_type", "status_id");

-- CreateIndex
CREATE INDEX "enquiries_follow_up_date_idx" ON "enquiries"("follow_up_date");

-- CreateIndex
CREATE INDEX "enquiries_created_at_idx" ON "enquiries"("created_at");

-- CreateIndex
CREATE INDEX "enquiries_is_deleted_idx" ON "enquiries"("is_deleted");

-- CreateIndex
CREATE INDEX "enquiry_history_enquiry_id_created_at_idx" ON "enquiry_history"("enquiry_id", "created_at");
