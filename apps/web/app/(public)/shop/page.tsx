import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@infiknit/database';
import { parseShopFilters, buildShopUrl } from '@infiknit/shared';
import { ShopFilterBar } from '@/components/shop/ShopFilterBar';
import { ShopProductCard } from '@/components/shop/ShopProductCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { Layers, ShieldCheck, ChevronLeft, ChevronRight, PackageX } from 'lucide-react';

export const revalidate = 0; // dynamic server rendering

interface ShopPageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

export async function generateMetadata({ searchParams }: ShopPageProps): Promise<Metadata> {
  const hasParams = Object.keys(searchParams).length > 0;

  return {
    title: 'Shop All Products | Sample & Bulk Catalogues | InfiKnit Apparel',
    description:
      'Browse the complete InfiKnit Apparel manufacturing catalogue. Evaluate authentic 50-piece sample runs or order bulk commercial production at 500+ MOQ.',
    alternates: {
      canonical: 'https://infiknitapparel.com/shop'
    },
    robots: {
      index: !hasParams,
      follow: true
    }
  };
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const filters = parseShopFilters(searchParams);

  // Check admin price display configuration
  let showPrices = process.env.SHOW_PUBLIC_PRICES === 'true';
  try {
    const priceSetting = await prisma.websiteSetting.findUnique({
      where: { key: 'PUBLIC_PRICE_DISPLAY' }
    });
    if (priceSetting && (priceSetting.value === 'true' || priceSetting.value === '1')) {
      showPrices = true;
    }
  } catch (err) {
    // If setting query fails or table empty, default to false (Price on enquiry)
  }

  // Construct Prisma WHERE clause
  const whereClause: any = {
    isPublished: true
  };

  if (filters.catalogueType && filters.catalogueType !== 'ALL') {
    whereClause.catalogueType = filters.catalogueType;
  }

  if (filters.category) {
    whereClause.category = {
      slug: filters.category
    };
  }

  if (filters.material) {
    whereClause.OR = [
      { fabricComposition: { contains: filters.material } },
      { material: { name: { contains: filters.material } } }
    ];
  }

  if (filters.size) {
    whereClause.variants = {
      some: {
        size: { equals: filters.size },
        isActive: true
      }
    };
  }

  if (filters.color) {
    const existingVariantFilter = whereClause.variants?.some || {};
    whereClause.variants = {
      some: {
        ...existingVariantFilter,
        colorName: { contains: filters.color },
        isActive: true
      }
    };
  }

  if (filters.q) {
    const searchFilter = [
      { title: { contains: filters.q } },
      { description: { contains: filters.q } }
    ];
    if (whereClause.OR) {
      whereClause.AND = [{ OR: whereClause.OR }, { OR: searchFilter }];
      delete whereClause.OR;
    } else {
      whereClause.OR = searchFilter;
    }
  }

  // Sorting logic
  let orderBy: any = { createdAt: 'desc' };
  if (filters.sort === 'price_asc') {
    orderBy = { basePrice: 'asc' };
  } else if (filters.sort === 'price_desc') {
    orderBy = { basePrice: 'desc' };
  } else if (filters.sort === 'title_asc') {
    orderBy = { title: 'asc' };
  }

  // Execute database queries in parallel
  let totalCount = 0;
  let products: any[] = [];
  let categories: { id: string; name: string; slug: string }[] = [];
  let rawProducts: { fabricComposition: string; variants: { size: string; colorName: string }[] }[] = [];

  try {
    [totalCount, products, categories, rawProducts] = await Promise.all([
      prisma.product.count({ where: whereClause }),
      prisma.product.findMany({
        where: whereClause,
        include: {
          category: true,
          material: true,
          variants: {
            where: { isActive: true }
          },
          images: {
            orderBy: { sortOrder: 'asc' }
          },
          priceTiers: {
            orderBy: { minQuantity: 'asc' }
          }
        },
        orderBy,
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit
      }),
      prisma.productCategory.findMany({
        select: { id: true, name: true, slug: true },
        orderBy: { name: 'asc' }
      }),
      prisma.product.findMany({
        where: { isPublished: true },
        select: {
          fabricComposition: true,
          variants: {
            where: { isActive: true },
            select: { size: true, colorName: true }
          }
        }
      })
    ]);
  } catch (error) {
    console.error('Failed to load shop products:', error);
  }

  // Extract distinct filter options
  const materials = Array.from(
    new Set(rawProducts.map((p) => p.fabricComposition).filter(Boolean))
  ).sort();
  const sizes = Array.from(
    new Set(
      rawProducts.flatMap((p) => p.variants.map((v) => v.size)).filter(Boolean)
    )
  ).sort();
  const colors = Array.from(
    new Set(
      rawProducts.flatMap((p) => p.variants.map((v) => v.colorName)).filter(Boolean)
    )
  ).sort();

  const totalPages = Math.ceil(totalCount / filters.limit) || 1;
  const currentPage = Math.min(filters.page, totalPages);

  return (
    <div className="bg-white min-h-screen">
      <div className="border-b border-[#E5E7EB] bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0F4C5C]">
                B2B Wholesale Catalogue • Tiruppur Manufacturing
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
                Manufacturing Catalogue
              </h1>
              <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">
                Evaluate 50-piece physical sample runs or source 500+ MOQ bulk production. Approved business accounts see wholesale tier pricing.
              </p>
            </div>

            {/* Segmented Catalogue Type Tabs */}
            <div className="inline-flex p-1 rounded-lg bg-white border border-[#E5E7EB] shadow-sm self-start">
              {[
                { label: 'All Styles', type: 'ALL' },
                { label: 'Sample (50 pcs)', type: 'SAMPLE' },
                { label: 'Bulk (500+ MOQ)', type: 'BULK' }
              ].map((tab) => {
                const active = (filters.catalogueType || 'ALL') === tab.type;
                return (
                  <Link
                    key={tab.type}
                    href={buildShopUrl({ ...filters, catalogueType: tab.type as any, page: 1 })}
                    className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F4C5C] text-white'
                        : 'text-[#374151] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-[#E5E7EB] text-xs text-[#374151]">
            <ShieldCheck className="w-4 h-4 text-[#0F4C5C] shrink-0" />
            <span>
              <strong>Strict B2B Separation:</strong> Sample orders require <strong>exactly 50 pieces</strong>; Bulk orders require <strong>at least 500 pieces</strong>.
              {!showPrices && (
                <> <Link href="/login" className="text-[#0F4C5C] font-semibold underline ml-1">Sign in</Link> or <Link href="/register" className="text-[#0F4C5C] font-semibold underline">Register</Link> for approved wholesale pricing.</>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Interactive Filter Bar */}
      <ShopFilterBar
        currentFilters={filters}
        categories={categories}
        materials={materials}
        sizes={sizes}
        colors={colors}
      />

      {/* Results Count Summary */}
      <div className="flex items-center justify-between text-xs text-brand-slate pt-2 border-b border-brand-border pb-3">
        <span>
          Showing <strong>{products.length}</strong> of <strong>{totalCount}</strong> published products
          {filters.catalogueType && filters.catalogueType !== 'ALL' && ` in ${filters.catalogueType} catalogue`}
        </span>
        <span>
          Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
        </span>
      </div>

      {/* Product Grid or Empty State */}
      {products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ShopProductCard
              key={product.id}
              product={product}
              showPrices={showPrices}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-brand-border rounded-xs p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 bg-brand-surface-alt rounded-full flex items-center justify-center mx-auto text-brand-slate">
            <PackageX className="w-7 h-7 stroke-[1.5]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-brand-navy">No products match your criteria</h3>
            <p className="text-xs text-brand-slate max-w-md mx-auto">
              We couldn&apos;t find any published products matching your selected filters. Try broadening your criteria or reset all filters.
            </p>
          </div>
          <div className="pt-2">
            <Link href="/shop">
              <Button variant="primary" size="sm">
                Reset All Filters
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Server-Side Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <Link
            href={buildShopUrl({ ...filters, page: Math.max(1, currentPage - 1) })}
            className={currentPage <= 1 ? 'pointer-events-none opacity-50' : ''}
            aria-disabled={currentPage <= 1}
          >
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              leftIcon={<ChevronLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
          </Link>

          <div className="flex items-center gap-1 px-3 text-xs font-medium text-brand-navy">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
              const isCurrent = p === currentPage;
              return (
                <Link
                  key={p}
                  href={buildShopUrl({ ...filters, page: p })}
                  className={`w-8 h-8 flex items-center justify-center rounded-xs transition-colors text-xs font-semibold ${
                    isCurrent
                      ? 'bg-brand-navy text-brand-canvas shadow-xs'
                      : 'hover:bg-brand-surface-alt text-brand-slate hover:text-brand-navy'
                  }`}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  {p}
                </Link>
              );
            })}
          </div>

          <Link
            href={buildShopUrl({ ...filters, page: Math.min(totalPages, currentPage + 1) })}
            className={currentPage >= totalPages ? 'pointer-events-none opacity-50' : ''}
            aria-disabled={currentPage >= totalPages}
          >
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Next
            </Button>
          </Link>
        </div>
      )}
      </div>
    </div>
  );
}
