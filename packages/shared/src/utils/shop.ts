export interface ShopFilterParams {
  catalogueType?: 'ALL' | 'SAMPLE' | 'BULK';
  category?: string;
  material?: string;
  size?: string;
  color?: string;
  q?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'title_asc';
  page: number;
  limit: number;
}

export function parseShopFilters(rawParams: Record<string, string | string[] | undefined>): ShopFilterParams {
  const getParam = (key: string): string | undefined => {
    const val = rawParams[key];
    if (Array.isArray(val)) return val[0]?.trim();
    if (typeof val === 'string') return val.trim();
    return undefined;
  };

  const rawType = (getParam('catalogueType') || getParam('type'))?.toUpperCase();
  let catalogueType: 'ALL' | 'SAMPLE' | 'BULK' = 'ALL';
  if (rawType === 'SAMPLE') catalogueType = 'SAMPLE';
  else if (rawType === 'BULK') catalogueType = 'BULK';

  const category = getParam('category') || undefined;
  const material = getParam('material') || undefined;
  const size = getParam('size')?.toUpperCase() || undefined;
  const color = getParam('color') || undefined;
  const q = getParam('q') || getParam('search') || undefined;

  const rawSort = getParam('sort')?.toLowerCase();
  let sort: 'newest' | 'price_asc' | 'price_desc' | 'title_asc' = 'newest';
  if (rawSort === 'price_asc' || rawSort === 'price_desc' || rawSort === 'title_asc') {
    sort = rawSort;
  }

  const rawPage = parseInt(getParam('page') || '1', 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const rawLimit = parseInt(getParam('limit') || '12', 10);
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 50 ? rawLimit : 12;

  return {
    catalogueType,
    category,
    material,
    size,
    color,
    q,
    sort,
    page,
    limit
  };
}

export function buildShopUrl(filters: Partial<ShopFilterParams>, baseUrl = '/shop'): string {
  const params = new URLSearchParams();

  if (filters.catalogueType && filters.catalogueType !== 'ALL') {
    params.set('catalogueType', filters.catalogueType);
  }
  if (filters.category) {
    params.set('category', filters.category);
  }
  if (filters.material) {
    params.set('material', filters.material);
  }
  if (filters.size) {
    params.set('size', filters.size);
  }
  if (filters.color) {
    params.set('color', filters.color);
  }
  if (filters.q) {
    params.set('q', filters.q);
  }
  if (filters.sort && filters.sort !== 'newest') {
    params.set('sort', filters.sort);
  }
  if (filters.page && filters.page > 1) {
    params.set('page', filters.page.toString());
  }

  const qs = params.toString();
  return qs ? `${baseUrl}?${qs}` : baseUrl;
}

export function getCatalogueBadgeInfo(catalogueType: string): {
  label: string;
  shortLabel: string;
  badgeClass: string;
  borderClass: string;
  ruleText: string;
} {
  const isSample = catalogueType.toUpperCase() === 'SAMPLE';
  if (isSample) {
    return {
      label: 'Sample (50 pcs)',
      shortLabel: '50 PCS',
      badgeClass: 'bg-[#FAF5EB] text-[#8C6B28] border-[#E8D5B5]',
      borderClass: 'border-brand-gold/40',
      ruleText: 'Strict Rule: Exactly 50 pieces'
    };
  }

  return {
    label: 'Bulk (MOQ 500 pcs)',
    shortLabel: '500+ MOQ',
    badgeClass: 'bg-brand-surface-alt text-brand-slate border-brand-border',
    borderClass: 'border-brand-border',
    ruleText: 'Volume Rule: Minimum 500 pieces'
  };
}

export function formatProductPrice(
  product: {
    basePrice: number | string;
    catalogueType: string;
    priceTiers?: Array<{ unitPrice: number | string }>;
  },
  showPrice: boolean
): { text: string; isEnquiry: boolean } {
  if (!showPrice) {
    return { text: 'Price on enquiry', isEnquiry: true };
  }

  const numPrice = Number(product.basePrice);
  const formatted = isNaN(numPrice) ? '0' : numPrice.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  if (product.catalogueType.toUpperCase() === 'SAMPLE') {
    return { text: `₹${formatted} / pc`, isEnquiry: false };
  }

  // BULK product
  if (product.priceTiers && product.priceTiers.length > 0) {
    const minTier = Math.min(...product.priceTiers.map(t => Number(t.unitPrice)));
    const minFormatted = isNaN(minTier) ? formatted : minTier.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    return { text: `From ₹${minFormatted} / pc`, isEnquiry: false };
  }

  return { text: `From ₹${formatted} / pc`, isEnquiry: false };
}
