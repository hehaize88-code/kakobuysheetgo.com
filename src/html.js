const PLACEHOLDER = "/placeholder.svg";
const DEFAULT_CNY_PER_USD = 7.2;

export function formatUsdFromCny(value, settings = {}) {
  const configuredRate = Number.parseFloat(String(settings.cny_per_usd || ""));
  const rate = Number.isFinite(configuredRate) && configuredRate > 0 ? configuredRate : DEFAULT_CNY_PER_USD;
  return (Math.max(0, Number(value) || 0) / rate).toFixed(2);
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function safeUrl(value, fallback = "#") {
  const raw = String(value || "").trim();
  if (!raw) return fallback;
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    const sanitized = raw.replace(/[\"'<>`]/g, "");
    return sanitized.startsWith("/media/") && !sanitized.includes("?") ? `${sanitized}?v=2` : sanitized;
  }
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return fallback;
  }
  return fallback;
}

export function productUrl(product) {
  const slug = String(product.category_slug || "AllProducts").replace(/[^a-z0-9-]/gi, "") || "AllProducts";
  return `/${slug}/${Number(product.id)}.html`;
}

function head({ title, description, canonical, css = "home", image = "", type = "website" }, settings) {
  const siteName = "CnbuySheet";
  const pageTitle = title ? `${title} | ${siteName}` : `China Shopping Spreadsheet 2026: W2C & QC Finds | ${siteName}`;
  const summary = description || settings.web_description || "China shopping spreadsheet finds";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(summary)}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#0a192f">
  <link rel="canonical" href="${escapeHtml(canonical || "/")}">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(summary)}">
  <meta property="og:type" content="${escapeHtml(type)}">
  <meta property="og:site_name" content="CnbuySheet">
  <meta property="og:url" content="${escapeHtml(canonical || "/")}">
  ${image ? `<meta property="og:image" content="${escapeHtml(image)}">` : ""}
  <meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/template/moban/pc/static/css/header.css?v=5">
  <link rel="stylesheet" href="/template/moban/pc/static/css/${css}.css?v=5">
  <link rel="stylesheet" href="/site.css?v=5">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>`;
}

function header(settings) {
  const first = settings.brand_first || "Cnbuy";
  const second = settings.brand_second || "Sheet";
  return `<header>
  <nav class="glass-nav" aria-label="Main navigation">
    <a href="/" class="logo-link"><div class="logo">${escapeHtml(first)}<span class="highlight">${escapeHtml(second)}</span></div></a>
    <button class="menu-toggle" type="button" aria-label="Toggle navigation"><i class="fas fa-bars"></i></button>
    <ul class="nav-links"><div class="nav-links-inner">
      <li><a href="/"><span class="link-text">Home</span></a></li>
      <li><a href="/AllProducts/"><span class="link-text">All Products</span></a></li>
      <li><a href="/#agents"><span class="link-text">Agents</span></a></li>
      <li><a href="/#about"><span class="link-text">Shopping Website</span></a></li>
      <li class="login-item"><a href="/yc.php" class="login-button"><span class="link-text">Login</span></a></li>
    </div></ul>
  </nav>
</header>
`;
}

function footer(settings) {
  return `<footer class="site-footer">
  <div class="container footer-inner">
    <div class="footer-brand">${escapeHtml(settings.brand_first || "Cnbuy")}<span>${escapeHtml(settings.brand_second || "Sheet")}</span></div>
    <p>China shopping spreadsheet finds for global buyers.</p>
    <nav class="breadcrumb" aria-label="Shopping guides"><a href="/w2c-spreadsheet/">W2C Spreadsheet</a> · <a href="/qc-photos/">QC Photos</a> · <a href="/weidian-spreadsheet/">Weidian</a> · <a href="/taobao-spreadsheet/">Taobao</a> · <a href="/reps-glossary/">Shopping Terms</a></nav>
    <p class="copyright">© ${new Date().getUTCFullYear()} CnbuySheet</p>
  </div>
</footer>
<script src="/app.js?v=8" defer></script>
</body></html>`;
}

const categoryIcons = {
  shoes: "fa-shoe-prints",
  "hoodies-sweaters": "fa-mitten",
  "t-shirts": "fa-shirt",
  jackets: "fa-vest",
  "pants-shorts": "fa-grip-lines-vertical",
  headwear: "fa-hat-cowboy",
  accessories: "fa-gem",
  jersey: "fa-person-running",
  electronics: "fa-laptop",
  "other-stuff": "fa-ellipsis",
  "short-sets": "fa-layer-group",
};

function productCard(product, settings, className = "product-card glass-card") {
  const url = productUrl(product);
  const image = safeUrl(product.main_image, PLACEHOLDER);
  return `<article class="${className}">
    <a href="${url}" class="product-image"><img src="${escapeHtml(image)}" alt="${escapeHtml(product.title)}" width="600" height="600" loading="lazy" decoding="async"></a>
    <div class="product-info">
      <a href="${url}" class="product-title"><h3>${escapeHtml(product.title)}</h3></a>
      <div class="product-meta">
        <div class="product-price" data-currency="USD" title="Converted from CNY">${formatUsdFromCny(product.price, settings)}</div>
        <div class="product-views"><i class="fas fa-eye"></i><span>${Number(product.views || 0)}</span></div>
      </div>
      <a href="${url}" class="add-to-cart-btn">Check the details</a>
    </div>
  </article>`;
}

export function renderHome({ settings, categories, products, origin }) {
  const categoryCards = categories.filter((category) => Number(category.parent_id) === 1).map((category) => {
    const icon = categoryIcons[category.slug] || "fa-tags";
    return `<a href="/${escapeHtml(category.slug)}/" class="category-item glass-card">
      <div class="category-icon"><i class="fas ${icon}"></i></div>
      <h3>${escapeHtml(category.name)}</h3>
      <span class="category-count">${Number(category.product_count || 0)} finds</span>
    </a>`;
  }).join("");
  return `${head({
    title: "China Shopping Spreadsheet 2026: W2C & QC Finds",
    description: "Browse China shopping finds with product photos, source prices, Weidian links and purchase options for leading shopping agents.",
    canonical: `${origin}/`,
  }, settings)}
<body><div id="particles-js"></div>${header(settings)}
<main>
  <section id="home" class="hero">
    <div class="hero-content">
      <span class="subheading">cnfanshome</span>
      <h1>The best <span class="highlight">China shopping</span> spreadsheet</h1>
      <p>Spreadsheets turned into web pages can help you buy faster and smarter from a variety of platforms</p>
      <div class="button-container"><a href="/AllProducts/" class="glow-button"><span class="btn-icon"><i class="fas fa-shopping-cart"></i></span><span class="btn-text">Shop Now</span></a></div>
    </div>
    <div class="hero-decoration"><div class="floating-shape shape1"></div><div class="floating-shape shape2"></div><div class="floating-shape shape3"></div></div>
  </section>
  <section id="categories" class="categories"><div class="container"><div class="category-grid">${categoryCards}</div></div></section>
  <section id="featured-products" class="featured-products"><div class="container">
    <div class="section-header"><span class="section-tag">Latest</span><h2>Latest Products</h2><p>Latest collection of products</p></div>
    ${products.length ? `<div class="product-carousel-container"><button class="carousel-arrow carousel-prev" aria-label="Previous"><i class="fas fa-chevron-left"></i></button><div class="products-carousel"><div class="carousel-track">${products.map((product) => productCard(product, settings)).join("")}</div></div><button class="carousel-arrow carousel-next" aria-label="Next"><i class="fas fa-chevron-right"></i></button></div>
    ` : '<p class="pending">New finds are coming soon.</p>'}<div class="view-all-container"><a href="/AllProducts/" class="view-all-btn">View All Products <i class="fas fa-arrow-right"></i></a></div>
  </div></section>
  <section id="about" class="services"><div class="container"><div class="section-header"><h2>Shopping Website</h2></div><div class="glass-card shops"><a href="https://weidian.com/">Weidian ↗</a><a href="https://www.taobao.com/">Taobao ↗</a><a href="https://www.1688.com/">1688 ↗</a></div></div></section>
  <section id="agents" class="services"><div class="container"><div class="section-header"><span class="section-tag">Agent</span><h2>What agent platforms do we support?</h2><p>Compatible with major overseas shopping platforms.</p></div><div class="platform-showcase glass-card"><div class="platform-grid">${["Kakobuy", "CNFans", "Oopbuy", "Mulebuy", "Superbuy", "Sugargoo", "AllChinaBuy", "LoveGoBuy", "Hoobuy", "OrientDig"].map((name) => `<span class="platform-item">${name}</span>`).join("")}</div></div></div></section>
</main>${footer(settings)}`;
}

function pagination({ page, pages, baseUrl, query, sort }) {
  if (pages <= 1) return "";
  const values = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  for (let value = start; value <= end; value += 1) values.push(value);
  const link = (value, label = String(value)) => {
    const params = new URLSearchParams();
    if (value > 1) params.set("page", String(value));
    if (query) params.set("q", query);
    if (sort && sort !== "new") params.set("sort", sort);
    const suffix = params.toString() ? `?${params}` : "";
    return `<a class="page-link${value === page ? " active" : ""}" href="${baseUrl}${suffix}">${label}</a>`;
  };
  return `<nav class="pagination" aria-label="Product pages">${page > 1 ? link(page - 1, "‹") : ""}${values.map((value) => link(value)).join("")}${page < pages ? link(page + 1, "›") : ""}</nav>`;
}

export function renderProductList({ settings, categories, currentCategory, products, total, page, pageSize, query, sort, origin, pathname }) {
  const title = currentCategory?.name || (query ? `Search: ${query}` : "All Products");
  const seoTitle = query ? `Search results for ${query}` : currentCategory ? `${currentCategory.name} W2C Spreadsheet` : "China Shopping Spreadsheet – All Products";
  const description = currentCategory?.seo_description || `Browse ${total} China shopping spreadsheet finds with product photos, source prices and direct seller links.`;
  const baseUrl = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const categoryButtons = [`<a class="filter-btn${!currentCategory ? " active" : ""}" href="/AllProducts/"><span class="btn-text">ALL</span></a>`]
    .concat(categories.filter((item) => Number(item.parent_id) === 1).map((item) => `<a class="filter-btn${currentCategory?.id === item.id ? " active" : ""}" href="/${escapeHtml(item.slug)}/"><span class="btn-text">${escapeHtml(item.name)}</span></a>`)).join("");
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const sortLink = (value, icon, label) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (value !== "new") params.set("sort", value);
    return `<a class="sort-btn${sort === value ? " active" : ""}" href="${baseUrl}${params.toString() ? `?${params}` : ""}"><i class="fas ${icon}"></i><span class="btn-text">${label}</span></a>`;
  };
  return `${head({ title: seoTitle, description, canonical: `${origin}${pathname}`, css: "list" }, settings)}
<body><div id="particles-js"></div>${header(settings)}
<main>
  <div class="page-header"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div>
  <section class="list-container">
    <div class="filter-bar"><div class="filter-section"><div class="filter-options">${categoryButtons}</div><div class="filter-actions"><div class="sort-options">${sortLink("new", "fa-clock", "Latest")}${sortLink("click", "fa-fire", "Popular")}${sortLink("price", "fa-sort-amount-up", "Price")}</div><form class="search-bar" action="/AllProducts/" method="get"><i class="fas fa-search search-icon"></i><input type="search" name="q" value="${escapeHtml(query)}" placeholder="Search products…"><button type="submit" class="search-btn"><i class="fas fa-arrow-right"></i></button></form></div></div></div>
    <div class="results-summary">${Number(total).toLocaleString("en-US")} products</div>
    <div class="product-grid">${products.length ? products.map((product) => productCard(product, settings)).join("") : `<div class="empty-state"><h2>No products found</h2><p>Try another search or category.</p></div>`}</div>
    ${pagination({ page, pages, baseUrl, query, sort })}
  </section>
</main>${footer(settings)}`;
}

function purchasePlatforms(sourceId) {
  const id = encodeURIComponent(sourceId || "");
  const weidian = encodeURIComponent(`https://weidian.com/item.html?itemID=${sourceId || ""}`);
  const favicon = (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  return [
    // Product links that currently open the matching item.
    ["Litbuy", "/template/moban/pc/static/images/litbuy.webp", `https://litbuy.com/product/weidian/${id}?inviteCode=787S6YCQZ`],
    ["USFans", "/template/moban/pc/static/images/usfans.webp", `https://www.usfans.com/product/3/${id}?ref=SWD92F`],
    ["Hoobuy", "/template/moban/pc/static/images/hoobuy.webp", `https://hoobuy.com/product/2/${id}?inviteCode=vXpLpmrX`],
    ["Kakobuy", "/template/moban/pc/static/images/kakobuy.webp", `https://kakobuy.com/item/details?url=${weidian}&affcode=rf8x8`],
    ["OOTDBuy", "/template/moban/pc/static/images/ootdbuy.png", `https://www.ootdbuy.com/goods/details?id=${id}&channel=weidian&inviteCode=179LQ1SVA`],
    ["OrientDig", "/template/moban/pc/static/images/orientdig.webp", `https://orientdig.com/product/?shop_type=weidian&id=${id}&ref=100114240`],
    ["Superbuy", "/template/moban/pc/static/images/superbuy.webp", `https://www.superbuy.com/en/page/buy/?url=${weidian}&partnercode=ES7pVI`],
    ["LoveGoBuy", "/template/moban/pc/static/images/lovegobuy.webp", `https://www.lovegobuy.com/product?id=${id}&shop_type=weidian&invite_code=161CPG`],
    ["JoyaGoo", favicon("joyagoo.com"), `https://joyagoo.com/product?id=${id}&platform=WEIDIAN`],
    ["HipoBuy", favicon("hipobuy.com"), `https://hipobuy.com/product/weidian/${id}`],
    ["FishGoo", favicon("fishgoo.com"), `https://www.fishgoo.com/#/product?productLink=${weidian}`],
    ["RizzitGo", favicon("rizzitgo.com"), `https://www.rizzitgo.com/detailPage?goodsId=${id}&source=3`],
    ["GTBuy", favicon("gtbuy.com"), `https://gtbuy.com/product/2/${id}`],
    ["SinaBuy", favicon("sinabuy.com"), `https://sinabuy.com/product/2/${id}`],
    ["CSSBuy", favicon("cssbuy.com"), `https://www.cssbuy.com/item-micro-${id}.html`],
    ["LoongBuy", favicon("loongbuy.com"), `https://www.loongbuy.com/product-details?weidian=${id}`],
    ["VigorBuy", favicon("vigorbuy.com"), `https://vigorbuy.com/product/2/${id}?utm_source=website&utm_medium=share&utm_campaign=product_details&utm_content=${id}`],
    ["LoloBuy", favicon("lolobuy.com"), `https://www.lolobuy.com/productDetail/${id}?url=${weidian}`],
    ["FansBuy", favicon("fansbuy.com"), `https://fansbuy.com/item-micro-${id}.html?url=${weidian}`],
    ["GoatedBuy", favicon("goatedbuy.com"), `https://m.goatedbuy.com/#/pages/goods/detail?spuNo=${id}&channel=WEIDIAN`],
    ["PantherBuy", favicon("pantherbuy.com"), `https://pantherbuy.com/product?id=${id}&platform=WEIDIAN`],
    ["TigBuy", favicon("tigbuy.com"), `https://tigbuy.com/item-micro-${id}.html`],

    // Kept for users but placed last because the platform currently requires
    // sign-in, redirects to its homepage, returns an error, or is unavailable.
    ["Oopbuy", "/template/moban/pc/static/images/oopbuy.webp", `https://oopbuy.com/product/weidian/${id}?inviteCode=U68CWQBN5`],
    ["Sugargoo", "/template/moban/pc/static/images/sugargoo.webp", `https://www.sugargoo.com/#/home/productDetail?productLink=${weidian}&memberId=1771881989097259278`],
    ["EastMallBuy", favicon("eastmallbuy.com"), `https://eastmallbuy.com/index/item/index.html?searchlang=en&url=${weidian}`],
    ["BoonBuy", favicon("boonbuy.com"), `https://boonbuy.com/product/2/${id}`],
    ["BBDbuy", favicon("bbdbuyeu.com"), `https://www.bbdbuyeu.com/goods/WEIDIAN/${id}?from=search`],
    ["iTaoBuy", favicon("itaobuy.com"), `https://www.itaobuy.com/product-detail?url=${weidian}`],
    ["OSSBuy", favicon("ossbuy.com"), `https://www.ossbuy.com/product-detail?url=${weidian}&spider_token=4572`],
    ["HubBuy", favicon("hubbuy.com"), `https://www.hubbuy.com/product/2/${id}?utm_source=website&utm_medium=share&utm_campaign=product_details&utm_content=${id}`],
    ["ACBuy", favicon("acbuy.com"), `https://www.acbuy.com/product?id=${id}&source=WD`],
    ["SpanBuy", favicon("spanbuy.com"), `https://spanbuy.com/en/detail/micro?num_iid=${id}&url=${weidian}`],
    ["BaseTao", favicon("basetao.com"), `https://www.basetao.com/best-taobao-agent-service/products/agent/weidian/${id}.html`],
    ["PikoBuy", "/template/moban/pc/static/images/pikobuy.png", `https://www.pikobuy.com/product/detail?productUrl=https://weidian.com/item.html?itemID=${id}`],
    ["PonyBuy", favicon("ponybuy.com"), `https://ponybuy.com/en-gb/goods?product_id=${id}&platform=3`],
    ["MyCNBox", favicon("mycnbox.com"), `https://mycnbox.com/product/2/${id}`],
    ["PandaBuy", favicon("pandabuy.com"), `https://www.pandabuy.com/product?url=${weidian}`],
    ["HagoBuy", favicon("hagobuy.com"), `https://www.hagobuy.com/item/details?url=${weidian}`],
    ["Mulebuy", "/template/moban/pc/static/images/mulebuy.webp", `https://mulebuy.com/zh/product/?shop_type=weidian&id=${id}&ref=200232406`],
    ["AllChinaBuy", "/template/moban/pc/static/images/allchinabuy.webp", `https://www.allchinabuy.com/en/page/buy/?url=${weidian}&partnercode=wbVgOT`],
  ];
}

export function renderProductDetail({ settings, product, related, origin }) {
  const canonical = `${origin}${productUrl(product)}`;
  const gallery = [product.main_image, ...product.images.map((image) => image.url)]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index);
  if (!gallery.length) gallery.push(PLACEHOLDER);
  const hasMultipleImages = gallery.length > 1;
  const gallerySlides = gallery.map((image, index) => `<div class="gallery-slide" data-gallery-slide role="group" aria-label="${index + 1} of ${gallery.length}"><img${index === 0 ? " id=\"mainProductImage\"" : ""} itemprop="image" src="${escapeHtml(safeUrl(image, PLACEHOLDER))}" alt="${escapeHtml(product.title)} ${index + 1}" draggable="false" ${index === 0 ? "fetchpriority=\"high\"" : "loading=\"lazy\""} decoding="async"></div>`).join("");
  const galleryThumbnails = gallery.map((image, index) => `<button class="thumbnail${index === 0 ? " active" : ""}" type="button" data-gallery-index="${index}" aria-label="Show product image ${index + 1}" aria-current="${index === 0 ? "true" : "false"}"><img src="${escapeHtml(safeUrl(image, PLACEHOLDER))}" alt="" loading="lazy" decoding="async"></button>`).join("");
  const platforms = purchasePlatforms(product.source_id);
  const sourceUrl = safeUrl(product.source_url || `https://weidian.com/item.html?itemID=${encodeURIComponent(product.source_id || "")}`);
  const usdPrice = formatUsdFromCny(product.price, settings);
  const description = product.seo_description || `View ${product.title} photos, source price, Weidian link and purchase options. Browse more ${product.category_name || "China shopping"} finds on CnbuySheet.`;
  return `${head({ title: product.seo_title || `${product.title} – W2C Link & Photos`, description, canonical, css: "detail", image: safeUrl(gallery[0], ""), type: "product" }, settings)}
<body><div id="particles-js"></div>${header(settings)}
<main class="detail-container">
  <div class="breadcrumb" itemscope itemtype="https://schema.org/BreadcrumbList"><span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a itemprop="item" href="/"><span itemprop="name">Home</span></a><meta itemprop="position" content="1"></span> / <span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a itemprop="item" href="/${escapeHtml(product.category_slug)}/"><span itemprop="name">${escapeHtml(product.category_name)}</span></a><meta itemprop="position" content="2"></span> / <span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><span itemprop="name">${escapeHtml(product.title)}</span><meta itemprop="position" content="3"></span></div>
  <section class="product-detail" itemscope itemtype="https://schema.org/Product">
    <link itemprop="url" href="${escapeHtml(canonical)}">
    <meta itemprop="sku" content="${escapeHtml(product.source_id || String(product.id))}">
    <meta itemprop="description" content="${escapeHtml(description)}">
    <div class="product-gallery" data-product-gallery>
      <div class="main-image gallery-viewport" data-gallery-viewport tabindex="0" role="region" aria-roledescription="carousel" aria-label="Product image gallery">
        <div class="gallery-track" data-gallery-track>${gallerySlides}</div>
        ${hasMultipleImages ? `<button class="gallery-nav gallery-prev" type="button" data-gallery-prev aria-label="Previous product image"><i class="fas fa-chevron-left" aria-hidden="true"></i></button><button class="gallery-nav gallery-next" type="button" data-gallery-next aria-label="Next product image"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>` : ""}
        <div class="gallery-counter" aria-live="polite"><span data-gallery-current>1</span><span aria-hidden="true"> / </span>${gallery.length}</div>
        ${hasMultipleImages ? `<div class="gallery-swipe-hint" aria-hidden="true"><i class="fas fa-arrows-left-right"></i><span>Swipe or drag</span></div>` : ""}
      </div>
      <div class="thumbnail-container" data-gallery-thumbnails aria-label="Product image thumbnails">${galleryThumbnails}</div>
    </div>
    <div class="product-info"><h1 class="product-title" itemprop="name">${escapeHtml(product.title)}</h1><div class="product-id">ID: ${escapeHtml(product.source_id)}</div><div class="product-meta"><div class="product-price" data-currency="USD" title="Converted from CNY" itemprop="offers" itemscope itemtype="https://schema.org/Offer"><link itemprop="url" href="${escapeHtml(canonical)}"><meta itemprop="priceCurrency" content="USD"><meta itemprop="price" content="${usdPrice}"><link itemprop="availability" href="https://schema.org/InStock">${usdPrice}</div><div class="product-views"><i class="fas fa-eye"></i><span>${Number(product.views || 0)}</span></div></div>
      <div class="product-actions"><button class="action-btn buy-now-btn" type="button" data-open-platforms><i class="fas fa-shopping-cart"></i> Buy Link</button><a href="${escapeHtml(sourceUrl)}" target="_blank" rel="nofollow noopener noreferrer" class="action-btn weidian-btn"><i class="fas fa-store"></i> Weidian Link</a><div class="actions-row"><button class="action-btn copy-link-btn" type="button" data-copy-url="${escapeHtml(canonical)}"><i class="fas fa-share-alt"></i> Share</button></div></div>

    </div>
  </section>
  ${product.description ? `<section class="product-copy glass-card"><h2>Product information</h2><p>${escapeHtml(product.description).replaceAll("\n", "<br>")}</p></section>` : ""}
  <section class="product-list"><h2 class="section-title">Related Products</h2><div class="product-grid">${related.map((item) => productCard(item, settings)).join("")}</div></section>
</main>
<div class="platform-modal" id="platformModal" hidden><div class="platform-modal-content"><button class="close-modal" type="button" data-close-modal>&times;</button><h3>Select Purchase Platform</h3><p class="modal-note">Choose an agent to open its purchase page.</p><div class="platform-list">${platforms.map(([name, image, url]) => `<a href="${escapeHtml(url)}" target="_blank" rel="nofollow noopener noreferrer" class="platform-option"><img src="${escapeHtml(image)}" alt="${escapeHtml(name)} logo" width="50" height="50"${name === "PikoBuy" ? ' style="width:100%;max-width:100px;background:#fff;border-radius:6px;padding:6px;box-sizing:border-box"' : ""} loading="lazy" decoding="async"><span>${escapeHtml(name)}</span></a>`).join("")}</div></div></div>
<div class="copy-success" id="copySuccess"><i class="fas fa-check-circle"></i> Link copied</div>
${footer(settings)}`;
}

export const SEO_GUIDES = {
  "/w2c-spreadsheet/": {
    title: "W2C Spreadsheet 2026: Product Links, Photos & Finds",
    heading: "W2C Spreadsheet for China Shopping Finds",
    description: "Use a searchable W2C spreadsheet with product photos, source prices, Weidian links and category filters for faster China shopping research.",
    intro: "W2C means where to cop: where a product can be found and which source link opens the original listing. CnbuySheet turns spreadsheet-style product research into searchable web pages so you can compare images, prices and categories before choosing a shopping agent.",
    sections: [
      ["What a useful W2C entry includes", "A useful entry should identify the product, show clear source images, display the original CNY price, provide a stable seller link and keep the product in the correct category. Those fields make it easier to compare finds without opening dozens of unrelated tabs."],
      ["How to use the spreadsheet", "Start with a category such as shoes, hoodies, jackets or accessories. Open the product page to review every available image, then use the Weidian link to check the source listing. When you are ready, the purchase button lets you choose from supported shopping agents."],
      ["Check before ordering", "Seller stock, colors, sizes and prices can change. Treat the spreadsheet as a discovery tool and confirm the current listing inside your selected agent before payment. Review warehouse photos when they become available and compare them with the seller images."],
    ],
  },
  "/rep-spreadsheet/": {
    title: "Rep Spreadsheet 2026: Product Finds & Source Links",
    heading: "Rep Spreadsheet with Searchable Product Finds",
    description: "Browse spreadsheet-style product finds with images, source prices, categories and direct seller links in one searchable catalog.",
    intro: "A rep spreadsheet is most useful when it helps shoppers verify a product rather than presenting a long list of unexplained links. CnbuySheet organizes finds by category and gives each item its own page with images, a source ID, pricing information and agent purchase options.",
    sections: [
      ["Search by product type", "Use category pages to narrow the catalog before opening individual products. This reduces duplicate searching and makes it easier to compare similar shoes, clothing, accessories and other finds."],
      ["Verify the source", "Open the original seller link and confirm that the listing still matches the title and images shown here. Product availability and seller terms are controlled by the source marketplace and can change after a spreadsheet entry is published."],
      ["Use photos as evidence", "Compare seller images with later warehouse QC photos whenever possible. Look at shape, materials, stitching, labels, measurements and visible defects instead of relying only on a product title."],
    ],
  },
  "/qc-photos/": {
    title: "QC Photos Guide: How to Check Product Images",
    heading: "How to Check QC Photos Before Shipping",
    description: "Learn how to review QC photos for shape, stitching, labels, color, measurements and visible defects before shipping a purchase.",
    intro: "QC photos are warehouse images taken after an item arrives from the seller. They help you decide whether the received item broadly matches the listing before it is packed for international shipping.",
    sections: [
      ["Start with the full shape", "Check the front, back and side profile first. Compare the overall proportions, symmetry and color with the seller images. Lighting can alter color, so use several photos rather than judging from one frame."],
      ["Inspect construction details", "Zoom in on seams, stitching, print alignment, hardware, soles, labels and edges. Look for stains, glue marks, loose threads, dents or damage that could affect use."],
      ["Confirm measurements", "For clothing and shoes, request or review measurement photos when sizing matters. Compare those measurements with an item you already own; size labels alone are not a reliable international standard."],
      ["Make a practical decision", "Separate cosmetic differences from functional problems. If an important detail is unclear, request an additional photo through the shopping agent before accepting or returning the item."],
    ],
  },
  "/weidian-spreadsheet/": {
    title: "Weidian Spreadsheet 2026: Product Links & Finds",
    heading: "Weidian Spreadsheet and Product Link Guide",
    description: "Browse Weidian product finds with source IDs, images, prices and purchase links for supported China shopping agents.",
    intro: "Weidian listings are commonly identified by an item ID inside the seller URL. CnbuySheet keeps that source ID with each product so the same listing can be opened directly or transferred to a supported shopping agent.",
    sections: [
      ["Read the source link", "A Weidian product URL normally contains an itemID value. Confirm that the ID, product images and current listing title match before placing an order."],
      ["Why agent links are offered", "Many international shoppers use a purchasing agent to place the domestic order, receive the item at a warehouse and arrange international shipping. The product page lets you select an agent without changing the underlying source item ID."],
      ["Listings can change", "A seller may change stock, options, price or even remove a listing. Always verify the live source page and the final agent order summary rather than relying on an older spreadsheet snapshot."],
    ],
  },
  "/taobao-spreadsheet/": {
    title: "Taobao Spreadsheet 2026: China Shopping Finds",
    heading: "Taobao Spreadsheet for Searchable Finds",
    description: "Use category filters, product images and source information to research Taobao and China shopping finds before ordering through an agent.",
    intro: "A Taobao spreadsheet should make product discovery easier while keeping enough source information for verification. Search by category, compare product images and check the current marketplace listing before ordering.",
    sections: [
      ["Find the right category", "Begin with the product type instead of a broad keyword. Category pages make it easier to compare similar items and avoid unrelated results."],
      ["Compare listing details", "Check available variants, seller photos, domestic shipping terms and the current price on the source page. Translated titles may differ, so images and item identifiers are important verification signals."],
      ["Review the warehouse result", "After the seller ships to the agent warehouse, use QC photos and measurements to confirm the received item before international parcel submission."],
    ],
  },
  "/how-to-buy/": {
    title: "How to Buy from China: W2C & Shopping Agent Guide",
    heading: "How to Use China Shopping Links",
    description: "A practical guide to finding a product, checking the seller link, choosing an agent, reviewing QC photos and preparing international shipping.",
    intro: "The usual process has five stages: find a source listing, submit it to a shopping agent, wait for domestic delivery, review warehouse QC photos and then select an international shipping option.",
    sections: [
      ["1. Find and verify", "Open a product page, review its images and source price, then open the original listing. Confirm the product options and seller information before continuing."],
      ["2. Choose an agent", "Use the purchase platform selector to open the same source item with a supported agent. Review the agent order page carefully because service fees, payment options and supported routes vary."],
      ["3. Review warehouse photos", "When the item arrives at the warehouse, compare QC photos and measurements with the source listing. Request more evidence if an important detail is not visible."],
      ["4. Prepare the parcel", "Confirm weight, dimensions, packaging choices, route restrictions, declared value and estimated charges before submitting international shipping."],
    ],
  },
  "/reps-glossary/": {
    title: "W2C, QC, GP, GL & RL Meaning: Shopping Terms",
    heading: "W2C and QC Shopping Terms Explained",
    description: "Understand common spreadsheet terms including W2C, QC, GP, GL, RL, batch and haul before using China shopping links.",
    intro: "Spreadsheet communities use short terms to describe product discovery and quality checks. Understanding them makes product pages, warehouse photos and buying discussions easier to follow.",
    sections: [
      ["W2C", "Where to cop. This normally refers to the source link or seller listing for a product."],
      ["QC", "Quality check. In shopping-agent use, this usually means the warehouse photos reviewed before international shipping."],
      ["GP", "Guinea pig. A shopper who orders a less-tested listing first and shares the result may be described as GPing the item."],
      ["GL and RL", "Green light and red light. GL generally means the item is acceptable to the buyer; RL means the buyer wants to reject, return or exchange it."],
      ["Batch and haul", "Batch identifies a production version or source grouping. A haul is a group of purchased items shipped or presented together."],
    ],
  },
};

export function renderSeoGuide({ settings, guide, origin, pathname }) {
  const sections = guide.sections.map(([heading, body]) => `<section><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(body)}</p></section>`).join("");
  return `${head({ title: guide.title, description: guide.description, canonical: `${origin}${pathname}`, css: "list" }, settings)}
<body><div id="particles-js"></div>${header(settings)}
<main class="detail-container">
  <div class="breadcrumb"><a href="/">Home</a> / <span>${escapeHtml(guide.heading)}</span></div>
  <div class="page-header"><h1>${escapeHtml(guide.heading)}</h1><p>${escapeHtml(guide.description)}</p></div>
  <article class="product-copy glass-card"><p>${escapeHtml(guide.intro)}</p>${sections}<p><a href="/AllProducts/">Browse all product finds</a> or start with <a href="/shoes/">shoes</a>, <a href="/hoodies-sweaters/">hoodies and sweaters</a>, <a href="/jackets/">jackets</a> and <a href="/accessories/">accessories</a>.</p></article>
</main>${footer(settings)}`;
}

function adminLayout(title, body, { session, notice = "", error = "" } = {}) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} - CnbuySheet 后台</title><link rel="stylesheet" href="/admin.css?v=5">${session?'<link rel="stylesheet" href="/desk.css?v=2"><script defer src="/desk.js?v=3"></script>':""}</head><body class="admin-body${session?" desk":""}">
  ${session ? desktopShell(session) : ""}
  <main class="admin-main">${notice ? `<div class="notice success">${escapeHtml(notice)}</div>` : ""}${error ? `<div class="notice error">${escapeHtml(error)}</div>` : ""}${body}</main>
  <script src="/admin.js?v=5" defer></script></body></html>`;
}

export function renderLogin({error="",configured=true,code="",stamp="",proof="",setupProof=""}={}){
 const content=`<div class="sign"><img src="/logo.png" alt="后台管理"><section class="login-card">
 <form method="post" action="/yc.php/login">
 ${configured?"":`<p>请粘贴激活码或选择激活文件，再设置至少 10 位密码。</p><label><input type="password" name="activation" aria-label="首次激活码" placeholder="粘贴激活码或文件内容" autocomplete="off" data-check="${setupProof}" required></label><div class="activationBox"><input type="file" id="activationFile" accept=".txt,text/plain" hidden><button type="button" id="loadActivation">选择激活文件</button><span role="status" id="activationResult"></span></div>`}
 <label><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 7 0 0 1 16 0v3"/></svg><input aria-label="用户名" name="username" placeholder="用户名" value="admin" autocomplete="username" required></label>
 <label><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v4"/></svg><input aria-label="密码" type="password" name="password" minlength="10" maxlength="128" placeholder="${configured?'密码':'设置管理员密码'}" autocomplete="${configured?'current-password':'new-password'}" required><button type="button" id="eye" aria-label="显示或隐藏密码"><svg viewBox="0 0 24 24"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></label>
 <label><svg viewBox="0 0 24 24"><path d="M12 2L3 6v6q0 6 9 10 9-4 9-10V6Z M8 12l3 3 5-6"/></svg><input aria-label="验证码" placeholder="验证码" name="captcha" inputmode="numeric" maxlength="4" required><a href="/yc.php" title="换一张" class="captcha">${code}</a></label>
 <input type="hidden" name="stamp" value="${stamp}"><input type="hidden" name="proof" value="${proof}">
 <button class="primary-button" type="submit">${configured?'登录':'设置密码并登录'}</button></form></section><a class="back" href="/">返回前台</a></div>`
 return adminLayout("后台登录",content,{error})
}

export function renderErrorPage(status, message, settings = {}) {
  return `${head({ title: String(status), description: message, css: "common" }, settings)}<body>${header(settings)}<main class="error-page"><span>${status}</span><h1>${escapeHtml(message)}</h1><a href="/">Return home</a></main>${footer(settings)}`;
}
