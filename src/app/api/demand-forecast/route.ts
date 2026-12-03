import { NextRequest, NextResponse } from 'next/server';
import { TtlLruCache } from '@/lib/ttl-lru-cache';
import { DEMAND_CATEGORIES, BenchmarkPart, CATEGORY_THRESHOLDS, CATEGORY_NEWS_KEYWORDS } from '@/lib/demand-forecast/benchmark';
import { detectCategories, isBlockedNewsSource } from '@/lib/demand-forecast/news-match';
import { translateToZhTW, isTranslatedZh, mapWithConcurrency } from '@/lib/demand-forecast/translate';
import { getEnabledSuppliers } from '@/lib/suppliers/registry';
import { PartResult, SupplierError } from '@/lib/suppliers/types';
import { getDemandForecastCache, setDemandForecastCache, saveDemandForecastSnapshot, getDemandForecastSnapshot7DaysAgo, getCustomThresholds, getGenericCache, setGenericCache } from '@/lib/db';
import { readCache, writeCache, buildSupplyCategorySummary, recalculateForecastPart, recalculatePartsCache, buildRiskContexts, readNewsCacheShared, writeNewsCacheShared, lifecycleFlag } from '@/lib/demand-forecast/cache-util';
import { evaluatePartRisk, computeBaseline } from '@/lib/demand-forecast/risk';
import { getActiveBenchmarkParts } from '@/lib/demand-forecast/roster';

export const dynamic = 'force-dynamic';

// 上次 mode=full 的執行摘要（供 mode=cached 回傳、workflow 驗證快照寫入健康度）
const LAST_FULL_RUN_KEY = 'forecast-last-full-run';

const RISK_WORDS = [
  'shortage', 'allocation', 'allocated', 'tight supply', 'lead time', 'leadtime',
  'price hike', 'price increase', 'supply constraint', 'backlog', 'capacity tight',
  'scarce', 'undersupply', 'stockout', 'eol', 'pcn',
];

const LIFECYCLE_WORDS = [
  'pcn', 'eol', 'nrnd', 'end of life', 'end-of-life', 'last time buy',
  'product change notification', 'product discontinuance', 'obsolete', 'obsolescence',
];

const CATEGORY_SEARCH_QUERIES: Record<string, string[]> = {
  C01: ['MLCC', '"ceramic capacitor"', '"multilayer ceramic capacitor"'],
  C02: ['PMIC', '"power management IC"', '"buck regulator"', '"voltage regulator"'],
  C03: ['MOSFET', '"power discrete"', '"power semiconductor"'],
  C04: ['DDR', 'DRAM', 'HBM', '"memory chip"', '"NOR flash"'],
  C05: ['MCU', 'microcontroller', '"automotive MCU"', 'STM32', 'Renesas'],
  C06: ['connector', '"board-to-board connector"', '"FPC connector"', '"wire-to-board connector"'],
  C07: ['crystal', 'oscillator', '"timing component"'],
  C08: ['TVS', '"ESD protection"', '"protection diode"'],
  C09: ['"analog IC"', 'sensor', '"op amp"', '"current sensor"'],
  C10: ['"interface IC"', '"CAN transceiver"', 'RS-485', '"Ethernet PHY"'],
  C11: ['inductor', 'choke', '"power inductor"'],
  C12: ['"aluminum capacitor"', '"polymer capacitor"', '"electrolytic capacitor"'],
  C13: ['optocoupler', '"digital isolator"', '"isolation IC"'],
  C14: ['Ethernet', '"networking IC"', '"Ethernet PHY"', 'retimer'],
  C15: ['"cooling fan"', '"liquid cooling"', '"heat sink"', '"power module"', '"power supply unit"'],
};

interface NewsItem {
  title: string;
  titleZh: string;
  link: string;
  source: string;
  publishedAt: string;
  snippet: string;
  snippetZh: string;
  categoryIds: string[];
  riskHit: boolean;
}

const PHRASE_TRANSLATIONS: Array<[RegExp, string]> = [
  [/\bAI\b/gi, 'AI'],
  [/\bMLCC\b/gi, 'MLCC'],
  [/\bPMIC\b/gi, 'PMIC'],
  [/\bDDR\b/gi, 'DDR'],
  [/\bDRAM\b/gi, 'DRAM'],
  [/\bHBM\b/gi, 'HBM'],
  [/\bMCU\b/gi, 'MCU'],
  [/\bMOSFETs?\b/gi, 'MOSFET'],
  [/\bshortages?\b/gi, '缺料'],
  [/\ballocation\b/gi, '配給'],
  [/\btight supply\b/gi, '供應吃緊'],
  [/\blead times?\b/gi, '交期'],
  [/\bprice hikes?\b/gi, '漲價'],
  [/\bprice increases?\b/gi, '漲價'],
  [/\bsupply chain\b/gi, '供應鏈'],
  [/\bsupply\b/gi, '供應'],
  [/\bdemand\b/gi, '需求'],
  [/\bcapacitors?\b/gi, '電容'],
  [/\bceramic capacitors?\b/gi, '陶瓷電容'],
  [/\bconnectors?\b/gi, '連接器'],
  [/\binductors?\b/gi, '電感'],
  [/\bcrystals?\b/gi, '晶體'],
  [/\boscillators?\b/gi, '振盪器'],
  [/\bsemiconductors?\b/gi, '半導體'],
  [/\bmemory\b/gi, '記憶體'],
  [/\bflash\b/gi, 'Flash'],
  [/\bpower\b/gi, '電源'],
  [/\bmanagement\b/gi, '管理'],
  [/\bregulators?\b/gi, '穩壓器'],
  [/\bdrives?\b/gi, '推動'],
  [/\bglobal\b/gi, '全球'],
  [/\braise prices?\b/gi, '提高價格'],
  [/\bmoves to raise prices?\b/gi, '計畫提高價格'],
  [/\bdeepens?\b/gi, '加深'],
  [/\bwill deepen\b/gi, '將加深'],
];

function roughTranslateZh(text: string): string {
  let output = decodeXml(text);
  for (const [pattern, replacement] of PHRASE_TRANSLATIONS) {
    output = output.replace(pattern, replacement);
  }
  return output;
}

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 類別標記走共用的字邊界比對（news-match.ts）；傳原文，縮寫規則需要大小寫
function tagCategories(text: string): string[] {
  const detected = new Set(detectCategories(text));
  return DEMAND_CATEGORIES.filter((cat) => detected.has(cat.categoryId)).map((cat) => cat.categoryId);
}

function parseGoogleNews(xml: string, signalWords: string[] = RISK_WORDS): NewsItem[] {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  return items.slice(0, 60).map((match) => {
    const block = match[1];
    const title = decodeXml(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
    const link = decodeXml(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '');
    const pubDate = decodeXml(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '');
    const source = decodeXml(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? 'Google News');
    const snippet = decodeXml(block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? '');
    const text = `${title} ${snippet}`;
    // 只採信標題／摘要實際命中關鍵字的類別。以前「查哪一類就硬貼哪一類」，
    // Google 對 C15 查詢回的尼泊爾救援設備、冰箱處理新聞全被貼成散熱／電源模組（2026-09-12 修正）。
    const categoryIds = tagCategories(text);
    return {
      title,
      titleZh: roughTranslateZh(title),
      link,
      source,
      publishedAt: pubDate,
      snippet,
      snippetZh: roughTranslateZh(snippet),
      categoryIds,
      riskHit: signalWords.some((word) => text.toLowerCase().includes(word)),
    };
  }).filter((item) => item.title && item.link && !isBlockedNewsSource(item.source));
}

function buildCategoryNewsUrl(categoryId: string, kind: 'shortage' | 'lifecycle'): string {
  const terms = CATEGORY_SEARCH_QUERIES[categoryId] ?? CATEGORY_NEWS_KEYWORDS[categoryId] ?? [];
  const signalQuery = kind === 'lifecycle'
    ? '(PCN OR EOL OR NRND OR "end of life" OR "last time buy" OR "product change notification" OR "product discontinuance")'
    : '(shortage OR allocation OR "lead time" OR "price increase" OR "tight supply")';
  const query = [
    'electronic components',
    signalQuery,
    `(${terms.join(' OR ')})`,
    'when:14d',
  ].join(' ');
  return `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
}

async function fetchCategoryNews(categoryId: string): Promise<NewsItem[]> {
  const url = buildCategoryNewsUrl(categoryId, 'shortage');
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'SpeedPart Demand Forecast/1.0' },
    next: { revalidate: 1800 },
  });
  if (!resp.ok) return [];
  const xml = await resp.text();
  return parseGoogleNews(xml).filter((item) => item.riskHit || item.categoryIds.length > 0);
}

async function fetchCategoryLifecycleNews(categoryId: string): Promise<NewsItem[]> {
  const url = buildCategoryNewsUrl(categoryId, 'lifecycle');
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'SpeedPart Demand Forecast/1.0' },
    next: { revalidate: 1800 },
  });
  if (!resp.ok) return [];
  const xml = await resp.text();
  return parseGoogleNews(xml, LIFECYCLE_WORDS).filter((item) => item.riskHit || item.categoryIds.length > 0);
}

function mergeNewsItems(items: NewsItem[]): NewsItem[] {
  const seen = new Map<string, NewsItem>();

  for (const item of items) {
    const existing = seen.get(item.link);
    if (!existing) {
      seen.set(item.link, item);
      continue;
    }

    seen.set(item.link, {
      ...existing,
      categoryIds: Array.from(new Set([...existing.categoryIds, ...item.categoryIds])),
      riskHit: existing.riskHit || item.riskHit,
    });
  }

  return Array.from(seen.values()).filter((item) => item.riskHit || item.categoryIds.length > 0);
}

const resolvedUrlCache = new TtlLruCache<string>({ maxEntries: 1000, ttlMs: 24 * 60 * 60 * 1000, maxBytes: 2 * 1024 * 1024 });

async function getDecodingParams(base64Str: string) {
  try {
    const url = `https://news.google.com/articles/${base64Str}`;
    const resp = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"
      },
      next: { revalidate: 3600 }
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const text = await resp.text();
    
    const sgMatch = text.match(/data-n-a-sg="([^"]+)"/);
    const tsMatch = text.match(/data-n-a-ts="([^"]+)"/);
    
    if (sgMatch && tsMatch) {
      return {
        signature: sgMatch[1],
        timestamp: tsMatch[1],
        base64Str
      };
    }
  } catch (err) {
    console.warn("[DECODER] Failed to get decoding params from articles page, trying RSS fallback...", err);
  }
  
  const url = `https://news.google.com/rss/articles/${base64Str}`;
  const resp = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"
    },
    next: { revalidate: 3600 }
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} on fallback`);
  const text = await resp.text();
  
  const sgMatch = text.match(/data-n-a-sg="([^"]+)"/);
  const tsMatch = text.match(/data-n-a-ts="([^"]+)"/);
  
  if (!sgMatch || !tsMatch) {
    throw new Error("Failed to find data-n-a-sg or data-n-a-ts in response");
  }
  
  return {
    signature: sgMatch[1],
    timestamp: tsMatch[1],
    base64Str
  };
}

async function decodeUrl(signature: string, timestamp: string, base64Str: string) {
  const url = "https://news.google.com/_/DotsSplashUi/data/batchexecute";
  const payload = [
    "Fbv4je",
    `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"${base64Str}",${timestamp},"${signature}"]`
  ];
  
  const fReq = JSON.stringify([[payload]]);
  const body = "f.req=" + encodeURIComponent(fReq);
  
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"
    },
    body
  });
  
  if (!resp.ok) throw new Error(`HTTP error ${resp.status}`);
  const text = await resp.text();
  
  const parts = text.split("\n\n");
  if (parts.length < 2) throw new Error("Invalid batchexecute response structure");
  
  const data = JSON.parse(parts[1]);
  const innerDataStr = data[0][2];
  const innerData = JSON.parse(innerDataStr);
  const decodedUrl = innerData[1];
  return decodedUrl;
}

async function decodeGoogleNewsUrl(sourceUrl: string): Promise<string> {
  const cachedUrl = resolvedUrlCache.get(sourceUrl);
  if (cachedUrl) return cachedUrl;
  try {
    const url = new URL(sourceUrl);
    const path = url.pathname.split("/");
    let base64Str = "";
    if (
      url.hostname === "news.google.com" &&
      path.length > 1 &&
      (path[path.length - 2] === "articles" || path[path.length - 2] === "read")
    ) {
      base64Str = path[path.length - 1];
    } else {
      return sourceUrl;
    }
    
    const params = await getDecodingParams(base64Str);
    const decoded = await decodeUrl(params.signature, params.timestamp, params.base64Str);
    if (decoded) {
      resolvedUrlCache.set(sourceUrl, decoded);
      return decoded;
    }
    return sourceUrl;
  } catch (err) {
    console.error("[DECODER] decodeGoogleNewsUrl failed for:", sourceUrl, err);
    return sourceUrl;
  }
}

// 翻譯走共用模組（gtx → Gemini 備援）；兩者都失敗回原文時，這裡再套詞彙級 roughTranslateZh 兜底
async function translateToZh(text: string): Promise<string> {
  if (!text?.trim()) return '';
  const translated = await translateToZhTW(text.trim());
  return isTranslatedZh(translated) ? translated : roughTranslateZh(translated);
}

async function fetchIndustryNews(): Promise<NewsItem[]> {
  const perCategory = await runWithConcurrency(DEMAND_CATEGORIES, 5, (cat) => fetchCategoryNews(cat.categoryId));
  const merged = mergeNewsItems(perCategory.flat());
  const decodedAll = await runWithConcurrency(merged, 4, async (item) => {
    if (item.riskHit) {
      const [decodedLink, translatedTitle, translatedSnippet] = await Promise.all([
        decodeGoogleNewsUrl(item.link),
        translateToZh(item.title),
        translateToZh(item.snippet)
      ]);
      return { 
        ...item, 
        link: decodedLink,
        titleZh: translatedTitle || item.titleZh,
        snippetZh: translatedSnippet || item.snippetZh
      };
    }
    return item;
  });
  // 解碼後才知道真正的網域，再過濾一次股票評論站（來源名稱與網域不一定相同）
  return decodedAll.filter((item) => !isBlockedNewsSource(item.source, item.link));
}

async function fetchLifecycleNews(): Promise<NewsItem[]> {
  const perCategory = await runWithConcurrency(DEMAND_CATEGORIES, 5, (cat) => fetchCategoryLifecycleNews(cat.categoryId));
  const merged = mergeNewsItems(perCategory.flat());
  const decoded = await runWithConcurrency(merged, 4, async (item) => {
    if (item.riskHit) {
      const [decodedLink, translatedTitle, translatedSnippet] = await Promise.all([
        decodeGoogleNewsUrl(item.link),
        translateToZh(item.title),
        translateToZh(item.snippet)
      ]);
      return { 
        ...item, 
        link: decodedLink,
        titleZh: translatedTitle || item.titleZh,
        snippetZh: translatedSnippet || item.snippetZh
      };
    }
    return item;
  });
  return decoded;
}

function bestResult(results: PartResult[]): PartResult | null {
  if (results.length === 0) return null;
  return [...results].sort((a, b) => {
    const stockDelta = b.quantityAvailable - a.quantityAvailable;
    if (stockDelta !== 0) return stockDelta;
    const priceA = a.unitPrice ?? Number.POSITIVE_INFINITY;
    const priceB = b.unitPrice ?? Number.POSITIVE_INFINITY;
    return priceA - priceB;
  })[0] ?? null;
}

// 快取內可能是「舊名單」的料件：以現行 benchmark 為準——補 role/subCategory、
// 剔除已汰換的料、名單新料補「尚未查詢」佔位（等下一次 mode=full 查到真資料）。
function alignPartsWithBenchmark(cachedParts: any[] | undefined, roster: BenchmarkPart[]) {
  const emptyPart = (part: BenchmarkPart) => ({
    ...part, supplierCount: null, totalStock: null, lowestPriceUsd: null, maxLeadTimeDays: null,
    summary: '尚未查詢', riskReasons: [],
  });
  if (!cachedParts || cachedParts.length === 0) return roster.map(emptyPart);
  const byKey = new Map(cachedParts.map((p: any) => [`${p.categoryId}-${String(p.mpn).toUpperCase()}`, p]));
  return roster.map((part) => {
    const hit = byKey.get(`${part.categoryId}-${part.mpn.toUpperCase()}`);
    return hit ? { ...hit, role: part.role, subCategory: part.subCategory } : emptyPart(part);
  });
}

// 將供應商名稱正規化為「公司」：Mouser HK / Mouser VN / Mouser → Mouser，避免重複計算
function supplierCompany(supplier: string): string {
  const s = supplier.toLowerCase();
  if (s.includes('mouser')) return 'Mouser';
  if (s.includes('digikey') || s.includes('digi-key')) return 'DigiKey';
  return supplier;
}

function summarizePart(
  part: BenchmarkPart,
  results: PartResult[],
  errors: string[],
  snapshot7DaysAgo?: any,
  customThresholds?: Record<string, { minStock: number; lowStock: number }>,
  baseline?: ReturnType<typeof computeBaseline>,
  zeroStreak = 0
) {
  const best = bestResult(results);
  // Mouser HK / VN 是同一家公司（同一全球庫存），合併計算避免供應商數與庫存重複計算。
  // 每家公司取「該公司各地區結果中的最大庫存」，再加總各公司。
  const stockByCompany = new Map<string, number>();
  for (const item of results) {
    const company = supplierCompany(item.supplier);
    const qty = Math.max(0, item.quantityAvailable || 0);
    stockByCompany.set(company, Math.max(stockByCompany.get(company) ?? 0, qty));
  }
  const totalStock = Array.from(stockByCompany.values()).reduce((sum, q) => sum + q, 0);
  const supplierCount = stockByCompany.size;
  const leadTimes = results
    .map((item) => item.leadTimeDays)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  const maxLeadTimeDays = leadTimes.length ? Math.max(...leadTimes) : null;
  const minLeadTimeDays = leadTimes.length ? Math.min(...leadTimes) : null;
  const hasApiMatch = supplierCount > 0;

  const lowestPriceUsd = results
    .map((item) => item.unitPrice)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    .sort((a, b) => a - b)[0] ?? null;

  // --- Lifecycle status detection from API responses ---
  const lifecycleStatuses = results
    .map((item) => item.lifecycleStatus ?? item.availabilityStatus ?? '')
    .filter(Boolean)
    .map((s) => s.trim());
  const normalizedStatuses = lifecycleStatuses.map((s) => s.toLowerCase());

  const isObsolete = normalizedStatuses.some((s) =>
    s.includes('obsolete') || s.includes('discontinued') || s === 'end of life' || s === 'eol'
  );
  const isLastTimeBuy = normalizedStatuses.some((s) =>
    s.includes('last time buy') || s.includes('ltb')
  );
  const isNRND = normalizedStatuses.some((s) =>
    s.includes('nrnd') || s.includes('not recommended')
  );
  // The best (most severe) lifecycle status string for display
  const lifecycleLabel = isObsolete
    ? lifecycleStatuses.find((s) => /obsolete|discontinued|end.of.life|eol/i.test(s)) ?? 'Obsolete'
    : isLastTimeBuy
      ? lifecycleStatuses.find((s) => /last.time.buy|ltb/i.test(s)) ?? 'Last Time Buy'
      : isNRND
        ? lifecycleStatuses.find((s) => /nrnd|not.recommended/i.test(s)) ?? 'NRND'
        : null;

  const evaluated = evaluatePartRisk(
    {
      categoryId: part.categoryId,
      hasApiMatch,
      totalStock,
      supplierCount,
      minLeadTimeDays,
      lowestPriceUsd,
      lifecycleStatus: lifecycleLabel,
      availabilityStatus: best?.availabilityStatus ?? '',
    },
    { thresholds: customThresholds, prev: snapshot7DaysAgo, baseline, zeroStreak }
  );

  return {
    ...part,
    description: best?.description ?? '',
    apiManufacturer: best?.manufacturer ?? '',
    supplierCount,
    totalStock,
    lowestPriceUsd,
    maxLeadTimeDays,
    minLeadTimeDays,
    availabilityStatus: best?.availabilityStatus ?? '',
    lifecycleStatus: lifecycleLabel,
    productUrl: best?.productUrl ?? '',
    checkedSuppliers: results.map((item) => item.supplier),
    errors,
    riskLevel: evaluated.riskLevel,
    summary: evaluated.summary,
    riskReasons: evaluated.riskReasons,
    alertKind: evaluated.alertKind,
    eventCodes: evaluated.eventCodes,
  };
}

async function runWithConcurrency<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = items[index++];
      results.push(await task(current));
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function searchBenchmarkPart(
  part: BenchmarkPart,
  activeThresholds: Record<string, { minStock: number; lowStock: number }>,
  counters?: { snapshotWriteFailures: number },
  ctx?: { prev: any | null; baseline: ReturnType<typeof computeBaseline>; zeroStreak?: number }
) {
  const suppliers = getEnabledSuppliers();
  const results: PartResult[] = [];
  const errors: string[] = [];

  await Promise.all(suppliers.map(async (supplier) => {
    try {
      const found = await supplier.search({ partNumber: part.mpn });
      results.push(...found);
    } catch (err) {
      if (err instanceof SupplierError) {
        errors.push(`${err.supplier}: ${err.code}`);
      } else {
        errors.push(`${supplier.name}: ERROR`);
      }
    }
  }));

  // ctx 由 runFullForecast 一次備妥（整批查一次歷史）；沒給才單顆查
  const snapshot7DaysAgo = ctx ? ctx.prev : await getDemandForecastSnapshot7DaysAgo(part.mpn);
  const summary = summarizePart(part, results, errors, snapshot7DaysAgo, activeThresholds, ctx?.baseline ?? null, ctx?.zeroStreak ?? 0);

  // 儲存今日快照以供後續比對趨勢；寫失敗要計數（快照是週報趨勢的唯一資料來源）
  const snapshotSaved = await saveDemandForecastSnapshot(
    part.mpn,
    summary.totalStock,
    summary.supplierCount,
    summary.lowestPriceUsd,
    summary.minLeadTimeDays,
    summary.maxLeadTimeDays,
    summary.riskLevel
  );
  if (!snapshotSaved && counters) counters.snapshotWriteFailures += 1;

  return summary;
}

type ForecastPartResult = ReturnType<typeof summarizePart>;

function buildNewsCategorySummary(news: NewsItem[]) {
  return DEMAND_CATEGORIES.map((cat) => {
    const items = news.filter((item) => item.categoryIds.includes(cat.categoryId));
    const riskCount = items.filter((item) => item.riskHit).length;
    // Require ≥2 risk news items to flag a category (reduces false positives)
    const isRisk = riskCount >= 2;
    return {
      ...cat,
      newsCount: items.length,
      riskNewsCount: riskCount,
      summary: isRisk ? '有缺料風險' : '正常',
    };
  });
}



interface NewsCache {
  updatedAt: string;
  news: NewsItem[];
  lifecycleNews: NewsItem[];
  newsCategorySummary: ReturnType<typeof buildNewsCategorySummary>;
  lifecycleCategorySummary: ReturnType<typeof buildNewsCategorySummary>;
}

let memoryNewsCache: NewsCache | null = null;
const attemptedNewsTranslations = new Set<string>();

/** 補譯既有新聞快取中仍為英文的標題／摘要，避免瀏覽器端再直連翻譯。 */
async function ensureNewsCacheTranslated(cache: NewsCache | null): Promise<NewsCache | null> {
  if (!cache || !Array.isArray(cache.news) || cache.news.length === 0) return cache;

  const targets = cache.news.filter((item) => {
    if (!item.riskHit) return false;
    const key = item.link || item.title;
    if (attemptedNewsTranslations.has(key)) return false;
    const needTitle = !isTranslatedZh(item.titleZh || item.title);
    const needSnippet = !!item.snippet && !isTranslatedZh(item.snippetZh || item.snippet);
    return needTitle || needSnippet;
  });
  if (targets.length === 0) return cache;

  if (attemptedNewsTranslations.size > 500) attemptedNewsTranslations.clear();

  let changed = false;
  const translatedByLink = new Map<string, NewsItem>();
  await mapWithConcurrency(targets, 4, async (item) => {
    const key = item.link || item.title;
    attemptedNewsTranslations.add(key);
    let next = item;
    if (!isTranslatedZh(item.titleZh || item.title)) {
      const titleZh = await translateToZh(item.title);
      if (titleZh && titleZh !== item.titleZh) {
        next = { ...next, titleZh };
        changed = true;
      }
    }
    if (item.snippet && !isTranslatedZh(item.snippetZh || item.snippet)) {
      const snippetZh = await translateToZh(item.snippet);
      if (snippetZh && snippetZh !== item.snippetZh) {
        next = { ...next, snippetZh };
        changed = true;
      }
    }
    translatedByLink.set(key, next);
  });

  if (!changed) return cache;
  const nextCache: NewsCache = {
    ...cache,
    news: cache.news.map((item) => translatedByLink.get(item.link || item.title) ?? item),
  };
  await writeNewsCache(nextCache);
  return nextCache;
}

async function readNewsCache(): Promise<NewsCache | null> {
  if (memoryNewsCache) return memoryNewsCache;
  const parsed = (await readNewsCacheShared()) as NewsCache | null;
  if (parsed) memoryNewsCache = parsed;
  return parsed;
}

async function writeNewsCache(data: NewsCache) {
  memoryNewsCache = data;
  await writeNewsCacheShared(data);
}

async function fetchAndCacheNews(): Promise<NewsCache> {
  // 只抓 RSS 缺料新聞；生命週期改用料件 API 的 lifecycleStatus 判定（見 buildLifecycleCategorySummaryFromParts），
  // 不再抓噪音極高的 RSS PCN/EOL 新聞。
  const news = await fetchIndustryNews();
  const newsCategorySummary = buildNewsCategorySummary(news);
  const cache: NewsCache = {
    updatedAt: new Date().toISOString(),
    news,
    lifecycleNews: [],
    newsCategorySummary,
    lifecycleCategorySummary: [],
  };
  await writeNewsCache(cache);
  return cache;
}



// 以料件 API 的 lifecycleStatus 建立「生命週期」類別摘要（取代 RSS 新聞，權威且零雜訊）
function buildLifecycleCategorySummaryFromParts(parts: any[]) {
  return DEMAND_CATEGORIES.map((cat) => {
    const inCat = parts.filter((p) => p.categoryId === cat.categoryId);
    let high = 0;
    let med = 0;
    for (const p of inCat) {
      const f = lifecycleFlag(p.lifecycleStatus);
      if (f === 'high') high++;
      else if (f === 'medium') med++;
    }
    return {
      ...cat,
      newsCount: high + med,
      riskNewsCount: high,
      summary: (high > 0 ? '有缺料風險' : med > 0 ? '中風險' : '正常') as '正常' | '有缺料風險' | '中風險',
    };
  });
}

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get('mode') ?? 'cached';

  // --- mode=cached: return cached data instantly (for page load) ---
  if (mode === 'cached') {
    const newsCache = await ensureNewsCacheTranslated(await readNewsCache());
    let partsCache = await readCache();
    if (partsCache) {
      partsCache = await recalculatePartsCache(partsCache);
    }
    const emptyCategories = DEMAND_CATEGORIES.map((cat) => ({
      ...cat, newsCount: 0, riskNewsCount: 0, checkedPartCount: 0, riskPartCount: 0, summary: '正常' as const,
    }));
    const cachedParts = alignPartsWithBenchmark(partsCache?.parts, await getActiveBenchmarkParts());
    return NextResponse.json({
      updatedAt: newsCache?.updatedAt ?? partsCache?.updatedAt ?? new Date().toISOString(),
      mode,
      news: newsCache?.news ?? [],
      lifecycleNews: [],
      categorySummary: partsCache?.categorySummary ?? emptyCategories,
      newsCategorySummary: newsCache?.newsCategorySummary ?? emptyCategories,
      lifecycleCategorySummary: buildLifecycleCategorySummaryFromParts(cachedParts),
      parts: cachedParts,
      // 上次 mode=full 的執行摘要（含快照寫入失敗數），供 weekly-forecast workflow 驗證
      lastFullRun: await getGenericCache(LAST_FULL_RUN_KEY),
    });
  }

  // --- mode=summary: fetch fresh news, return with cached parts ---
  if (mode === 'summary' || mode !== 'full') {
    const newsData = await fetchAndCacheNews();
    let partsCache = await readCache();
    if (partsCache) {
      partsCache = await recalculatePartsCache(partsCache);
    }
    const emptyCategories = DEMAND_CATEGORIES.map((cat) => ({
      ...cat, newsCount: 0, riskNewsCount: 0, checkedPartCount: 0, riskPartCount: 0, summary: '正常' as const,
    }));
    const summaryParts = alignPartsWithBenchmark(partsCache?.parts, await getActiveBenchmarkParts());
    return NextResponse.json({
      updatedAt: newsData.updatedAt,
      mode,
      news: newsData.news,
      lifecycleNews: [],
      categorySummary: partsCache?.categorySummary ?? emptyCategories,
      newsCategorySummary: newsData.newsCategorySummary,
      lifecycleCategorySummary: buildLifecycleCategorySummaryFromParts(summaryParts),
      parts: summaryParts,
    });
  }

  // --- mode=full ---
  // In-flight lock：邊緣 50 秒切斷後 workflow 會重打 mode=full，但伺服器端上一輪仍在跑；
  // 沒有鎖會併發重查同一批料、浪費 DigiKey/Mouser 額度並互相覆寫快取。
  // Railway 為單一 instance，模組層級的 promise 鎖即足夠（不需分散式鎖）。
  const g = globalThis as unknown as { __forecastFullRun?: Promise<any> | null };
  if (!g.__forecastFullRun) {
    g.__forecastFullRun = runFullForecast().finally(() => {
      g.__forecastFullRun = null;
    });
  } else {
    console.log('[FORECAST] full run already in flight; sharing its result');
  }
  const payload = await g.__forecastFullRun;
  // 快照寫入系統性失敗（≥10 顆）→ 回 500，讓排程端告警而不是靜默斷趨勢
  return NextResponse.json(payload, { status: payload.snapshotWriteFailures >= 10 ? 500 : 200 });
}

// mode=full 實際執行（單飛，由 GET 內的 in-flight lock 保證同時只有一輪）
async function runFullForecast() {
  const newsData = await fetchAndCacheNews();

  // Load existing cache to get previously queried parts
  const cached = await readCache();
  const cachedPartsMap = new Map<string, any>();
  if (cached?.parts) {
    for (const p of cached.parts) {
      if (p.mpn) {
        cachedPartsMap.set(p.mpn, p);
      }
    }
  }

  // 門檻整輪查一次就好——先前放在 searchBenchmarkPart 內，150 顆會重複打 150 次相同 DB 查詢
  const dbThresholds = await getCustomThresholds();
  const activeThresholds = dbThresholds ? { ...CATEGORY_THRESHOLDS, ...dbThresholds } : CATEGORY_THRESHOLDS;

  // 上次快照與自身歷史基準：整輪查一次（原本每顆料各打一次 DB，150 顆＝150 次查詢）
  // 名單＝底稿＋DB 覆蓋層（成分審查的除名／遞補），每輪查一次
  const rosterParts = await getActiveBenchmarkParts();
  const riskContexts = await buildRiskContexts(rosterParts.map((p) => p.mpn));
  const contextFor = (mpn: string) => riskContexts.get(mpn) ?? { prev: null, baseline: null, zeroStreak: 0 };

  // Pre-populate parts array with cached parts or empty placeholders to preserve order
  const parts: any[] = await Promise.all(
    rosterParts.map(async (part) => {
      const cachedPart = cachedPartsMap.get(part.mpn);
      if (cachedPart) {
        return await recalculateForecastPart(cachedPart, activeThresholds, contextFor(part.mpn));
      }
      return {
        ...part,
        supplierCount: null,
        totalStock: null,
        lowestPriceUsd: null,
        maxLeadTimeDays: null,
        summary: '尚未查詢',
        riskReasons: [],
      };
    })
  );

  const cacheTTL = 12 * 60 * 60 * 1000; // 12 hours TTL for cached parts
  // Progressive save 改為每 10 顆存一次：邊緣切斷後接力續跑的粒度仍夠細，
  // 但不再每查一顆就整包重寫 150 顆的大 JSON（原本一輪 150 次大寫入）。
  const SAVE_EVERY = 10;
  let liveQueriedCount = 0;
  const counters = { snapshotWriteFailures: 0 };

  // Query parts with concurrency (10 parallel workers for faster completion)
  await runWithConcurrency(
    rosterParts.map((part, idx) => ({ part, idx })),
    10,
    async ({ part, idx }) => {
      const cachedPart = cachedPartsMap.get(part.mpn);
      const isCacheValid =
        cachedPart &&
        cachedPart.queryTime &&
        Date.now() - cachedPart.queryTime < cacheTTL &&
        cachedPart.supplierCount !== null;

      if (isCacheValid) {
        const recalculated = await recalculateForecastPart(cachedPart, activeThresholds, contextFor(part.mpn));
        parts[idx] = recalculated;
        return recalculated;
      }

      // Query live API
      const result = await searchBenchmarkPart(part, activeThresholds, counters, contextFor(part.mpn));
      const resultWithTime = {
        ...result,
        queryTime: Date.now(),
      };

      // Update in-place to preserve index order
      parts[idx] = resultWithTime;

      liveQueriedCount += 1;
      if (liveQueriedCount % SAVE_EVERY === 0) {
        const currentSummary = buildSupplyCategorySummary(parts);
        await writeCache({
          updatedAt: new Date().toISOString(),
          parts,
          categorySummary: currentSummary,
        });
      }

      return resultWithTime;
    }
  );

  const categorySummary = buildSupplyCategorySummary(parts);
  const updatedAt = new Date().toISOString();

  // Save fully updated cache at the end
  await writeCache({
    updatedAt,
    parts,
    categorySummary,
  });

  if (counters.snapshotWriteFailures > 0) {
    console.error(`[FORECAST] ${counters.snapshotWriteFailures} 顆料件的快照寫入失敗（趨勢資料可能缺口）`);
  }
  // 排程會接力呼叫 mode=full 多次：同一輪（1 小時內）的查詢數與失敗數要累加；
  // 全部命中快取的收尾呼叫不寫入，否則會把前面的失敗數蓋成 0、讓 workflow 告警失效。
  if (liveQueriedCount > 0) {
    const prev = await getGenericCache(LAST_FULL_RUN_KEY);
    const sameRun = !!prev?.at && Date.now() - Date.parse(prev.at) < 60 * 60 * 1000;
    await setGenericCache(LAST_FULL_RUN_KEY, {
      at: updatedAt,
      liveQueried: liveQueriedCount + (sameRun ? prev.liveQueried ?? 0 : 0),
      snapshotWriteFailures: counters.snapshotWriteFailures + (sameRun ? prev.snapshotWriteFailures ?? 0 : 0),
    });
  }

  return {
    updatedAt,
    mode: 'full',
    news: newsData.news,
    lifecycleNews: [],
    categorySummary,
    newsCategorySummary: newsData.newsCategorySummary,
    lifecycleCategorySummary: buildLifecycleCategorySummaryFromParts(parts),
    parts,
    snapshotWriteFailures: counters.snapshotWriteFailures,
  };
}
