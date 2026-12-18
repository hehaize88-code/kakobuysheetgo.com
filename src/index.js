import {
  addProductImage,
  getCategories,
  getProduct,
  getSettings,
  listProducts,
  relatedProducts,
  saveProduct,
} from "./db.js";
import {
  renderAdminProducts,
  renderErrorPage,
  renderHome,
  renderLogin,
  renderProductDetail,
  renderProductForm,
  renderProductList,
  renderSeoGuide,
  safeUrl,
  SEO_GUIDES,
} from "./html.js";
import {
  clearSessionCookie,
  createSession,
  getCookie,
  readSession,
  sessionCookie,
  verifyPassword,
} from "./security.js";

const DEFAULT_SETTINGS = {
  web_name: "Kakobuy Spreadsheet Finds",
  web_title: "Kakobuy",
  web_description: "China shopping spreadsheet finds",
  web_keywords: "kakobuy,chinabuy,spreadsheet",
  brand_first: "Cnbuy",
  brand_second: "Sheet",
  contact_url: "#",
  cny_per_usd: "7.20",
};

const securityHeaders = {
  "Content-Security-Policy": `default-src 'self'; style-src 'self' https://cdnjs.cloudflare.com; font-src 'self' https://cdnjs.cloudflare.com; img-src 'self' data: https:; script-src 'self' ; connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://cloudflareinsights.com; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'`,
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function html(body, status = 200, extraHeaders = {}) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      ...securityHeaders,
      ...extraHeaders,
    },
  });
}

function adminHtml(body, status = 200, extraHeaders = {}) {
  return html(body, status, { "Cache-Control": "no-store", ...extraHeaders });
}

function redirect(location, headers = {}) {
  return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store", ...headers } });
}

function permanentRedirect(location) {
  return new Response(null, { status: 301, headers: { Location: location, "Cache-Control": "public, max-age=3600" } });
}

function integer(value, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function decimal(value, fallback = 0) {
  const parsed = Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

async function currentSession(request, env) {
  if (!env.SESSION_SECRET) return null;
  const session = await readSession(getCookie(request, "sheetgo_admin"), env.SESSION_SECRET);
  if (!session || session.sub !== (env.ADMIN_USERNAME || "admin")) return null;
  return session;
}

function csrfValid(form, session) {
  const supplied = String(form.get("csrf") || "");
  return Boolean(supplied && session?.csrf && supplied === session.csrf);
}

function imageExtension(type) {
  return ({
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  })[type] || "";
}

async function serveStoredImage(env, path) {
  const key = decodeURIComponent(path.slice("/media/".length));
  if (!key || key.includes("..") || key.startsWith("/")) return new Response("Not found", { status: 404 });
  const value = await env.DB.prepare("SELECT content_type, data FROM uploaded_files WHERE key = ?").bind(key).first();
  if (!value?.data) return new Response("Not found", { status: 404 });
  const bytes = Array.isArray(value.data) ? new Uint8Array(value.data) : value.data;
  return new Response(bytes, {
    headers: {
      "Content-Type": value.content_type || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function activationCode(raw){
 const cleaned=String(raw||"").normalize("NFKC").replace(/[\u200b-\u200f\ufeff]/g,"").trim()
 return cleaned.match(/(?:^|[^\w-])([\w-]{32})(?![\w-])/)?.[1]||cleaned
}
async function login(request,env){
 const form=await request.formData()
 const username=String(form.get('username')||'').trim()
 const password=String(form.get('password')||'')
 const stamp=String(form.get('stamp'))
 if(!/^\d{13}$/.test(stamp)||Date.now()-Number(stamp)>600000||form.get('proof')!==bytesToHex(await hmac(env.SESSION_SECRET,stamp+":"+form.get('captcha'))))return signInPage(env,"验证码不正确或已过期")
 if(username!=='admin')return signInPage(env,'用户名或密码错误')
 if(!env.ADMIN_PASSWORD_HASH){
   const activation=activationCode(form.get("activation"))
   const digest=bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(activation))))
   if(!activation||!env.ACTIVATION_SHA256||digest!==env.ACTIVATION_SHA256.trim().toLowerCase())return signInPage(env,"首次激活码无效。")
   if(password.length<10||password.length>128)return signInPage(env,'请设置 10 至 128 位密码')
   const result=await env.DB.prepare("UPDATE owner SET password_hash=? WHERE id=1 AND password_hash IS NULL").bind(await hashPassword(password)).run()
   if(!result.meta.changes)return signInPage(env,'管理员已创建，请重新登录')
 }else if(!await verifyPassword(password,env.ADMIN_PASSWORD_HASH))return signInPage(env,'用户名或密码错误')
  const token = await createSession(username, env.SESSION_SECRET);
  return redirect("/yc.php", { "Set-Cookie": sessionCookie(token) });
}

async function uploadProductImages(env, db, productId, title, files, startSort = 0) {
  if (!files.length) return [];
  const uploaded = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const extension = imageExtension(file.type);
    if (!extension) throw new Error(`${file.name || "图片"} 的格式不支持`);
    if (file.size > 1.5 * 1024 * 1024) throw new Error(`${file.name || "图片"} 超过 1.5MB`);
    if (file.size < 1) continue;
    const key = `products/${productId}/${crypto.randomUUID()}.${extension}`;
    await db.prepare("INSERT INTO uploaded_files(key, content_type, data, size, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(key, file.type, new Uint8Array(await file.arrayBuffer()), file.size, Math.floor(Date.now() / 1000)).run();
    const url = `/media/${key}`;
    await addProductImage(db, { productId, url, alt: title, sortOrder: startSort + index, storage: "d1", storageKey: key });
    uploaded.push(url);
  }
  return uploaded;
}

async function saveProductRequest(request, env, session) {
  const form = await request.formData();
  if (!csrfValid(form, session)) return new Response("Invalid CSRF token", { status: 403 });
  const id = integer(form.get("id"), 0);
  const existing = id ? await getProduct(env.DB, id, true) : null;
  if (id && !existing) return new Response("Product not found", { status: 404 });
  const categories = await getCategories(env.DB, true);
  const categoryId = integer(form.get("category_id"), 0);
  const title = String(form.get("title") || "").trim().slice(0, 200);
  const category = categories.find((item) => Number(item.id) === categoryId && Number(item.parent_id) === 1);
  const cover=form.get("cover"); const hasCover=!!cover?.size;
  const files = [...(hasCover?[cover]:[]),...form.getAll("images")].filter((item) => item && typeof item.arrayBuffer === "function" && item.size > 0);
  let error = "";
  if (!title) error = "请填写产品标题。";
  else if (!category) error = "请选择有效分类。";
  else if (form.has("editor") && (!String(form.get("price")??"").trim() || decimal(form.get("price"),-1)<0)) error="请填写正确的价格。";
  else if (files.length > 10+Number(hasCover)) error = "一次最多上传 10 张图片。";
  else {
    const badFile = files.find((file) => !imageExtension(file.type) || file.size > 1.5 * 1024 * 1024);
    if (badFile) error = `${badFile.name || "图片"} 格式不支持或超过 1.5MB。`;
  }
  const mainImageInput = String(form.get("main_image") || "").trim();
  const mainImage = safeUrl(mainImageInput, "").replace(/^(\/media\/[^?]+)\?v=2$/, "$1");
  const values = {
    id,
    categoryId,
    title,
    subtitle: String(form.get("subtitle") || "").trim().slice(0, 200),
    mainImage,
    price: decimal(form.get("price")),
    crossedPrice: decimal(form.get("crossed_price")),
    status: String(form.get("status")) === "0" ? 0 : 1,
    seoTitle: String(form.get("seo_title") || "").trim().slice(0, 200),
    seoKeywords: String(form.get("seo_keywords") || "").trim().slice(0, 300),
    seoDescription: String(form.get("seo_description") || "").trim().slice(0, 1000),
    description: String(form.get("description") || "").trim().slice(0, 20000),
    sourceId: String(form.get("source_id") || "").trim().slice(0, 100),
    sourceUrl: safeUrl(String(form.get("source_url") || "").trim(), ""),
  };
  const extra=readFields(form)
  const ordered=form.has("image_order")
  if(ordered){
    if(!/^\d{1,100}$/.test(values.sourceId))error="请填写数字形式的微店商品 ID。"
    const oldLink="https://weidian.com/item.html?itemID="+existing?.source_id
    if(!values.sourceUrl||values.sourceUrl===oldLink)values.sourceUrl="https://weidian.com/item.html?itemID="+values.sourceId
    const kept=existing?.images?.some(im=>!form.getAll('delete_image').includes(String(im.id)))
    if(!kept&&!files.length&&!String(form.get("image_urls")||"").split(/\r?\n/).some(u=>safeUrl(u.trim(),''))&&!mainImage)error="请上传商品图片。"
  }
  if (error) {
    const draft = { ...(existing || {}), ...values, category_id: categoryId };
    return adminHtml(renderProductForm({ session, categories, product:{...draft,...Object.fromEntries(form),id,images:existing?.images||[],extra}, error }), 400);
  }

  const productId = await saveProduct(env.DB, values);
  if(form.has("editor"))await env.DB.batch([
    env.DB.prepare("INSERT INTO product_fields(product_id,data) VALUES(?,?) ON CONFLICT(product_id) DO UPDATE SET data=excluded.data").bind(productId,JSON.stringify(extra)),
    env.DB.prepare("UPDATE products SET sort_order=? WHERE id=?").bind(integer(form.get("sort_order"),100,0,999999),productId)
  ]);
  const deleteIds = form.getAll("delete_image").map((value) => integer(value, 0)).filter(Boolean);
  if (deleteIds.length) {
    const placeholders = deleteIds.map(() => "?").join(",");
    const rows = await env.DB.prepare(`SELECT id, storage, storage_key FROM product_images WHERE product_id = ? AND id IN (${placeholders})`).bind(productId, ...deleteIds).all();
    for (const row of rows.results || []) {
      if (row.storage === "d1" && row.storage_key) await env.DB.prepare("DELETE FROM uploaded_files WHERE key = ?").bind(row.storage_key).run();
    }
    await env.DB.prepare(`DELETE FROM product_images WHERE product_id = ? AND id IN (${placeholders})`).bind(productId, ...deleteIds).run();
  }

  const imageUrls = String(form.get("image_urls") || "").split(/\r?\n/).map((value) => safeUrl(value.trim(), "")).filter(Boolean).slice(0, 20);
  let sortOrder = 1000;
  for (const url of imageUrls) {
    await addProductImage(env.DB, { productId, url, alt: title, sortOrder });
    sortOrder += 1;
  }
  const uploaded = await uploadProductImages(env, env.DB, productId, title, files, 2000);
  const remaining=existing?.images?.filter(x=>!deleteIds.includes(x.id))||[];
  const removed=existing?.images?.some(x=>deleteIds.includes(x.id)&&x.url===mainImage);
  let firstImage = (hasCover?uploaded[0]:"") || (!removed&&mainImage) || remaining[0]?.url || imageUrls[0] || uploaded[0] || "";
  if(ordered){
    const rows=(await env.DB.prepare("SELECT id,url FROM product_images WHERE product_id=? ORDER BY sort_order,id").bind(productId).all()).results
    const byKey=new Map(rows.map(r=>["i"+r.id,r]))
    uploaded.slice(Number(hasCover)).forEach((url,i)=>byKey.set("n"+i,rows.find(r=>r.url===url)))
    const keys=String(form.get("image_order")).split(",")
    const coverRow=hasCover?rows.find(r=>r.url===uploaded[0]):null
    const sorted=[...new Set([coverRow,...keys.map(k=>byKey.get(k)),...rows].filter(Boolean))]
    const manual=mainImage&&!removed&&(!existing?.images?.some(im=>im.url===mainImage)||mainImage!==existing?.main_image)
    firstImage=coverRow?.url||(manual?mainImage:sorted[0]?.url)||""
    const updates=sorted.map((r,i)=>env.DB.prepare("UPDATE product_images SET sort_order=? WHERE id=? AND product_id=?").bind(i,r.id,productId))
    updates.push(env.DB.prepare("UPDATE products SET main_image=? WHERE id=?").bind(firstImage,productId))
    await env.DB.batch(updates)
  }else if(firstImage!==mainImage){
    await env.DB.prepare("UPDATE products SET main_image = ? WHERE id = ?").bind(firstImage,productId).run()
  }
  return redirect(`/yc.php?saved=1&id=${productId}`);
}

async function deleteProductRequest(request, env, session, id) {
  const form = await request.formData();
  if (!csrfValid(form, session)) return new Response("Invalid CSRF token", { status: 403 });
  const images = await env.DB.prepare("SELECT storage, storage_key FROM product_images WHERE product_id = ?").bind(id).all();
  for (const image of images.results || []) {
    if (image.storage === "d1" && image.storage_key) await env.DB.prepare("DELETE FROM uploaded_files WHERE key = ?").bind(image.storage_key).run();
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM product_images WHERE product_id = ?").bind(id),
    env.DB.prepare("DELETE FROM product_fields WHERE product_id = ?").bind(id),
    env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id),
  ]);
  return redirect("/yc.php?deleted=1");
}

async function saveCurrencyRate(request, env, session) {
  const form = await request.formData();
  if (!csrfValid(form, session)) return new Response("Invalid CSRF token", { status: 403 });
  const rate = Number.parseFloat(String(form.get("cny_per_usd") || ""));
  if (!Number.isFinite(rate) || rate < 1 || rate > 20) {
    return redirect("/yc.php?rate_error=1");
  }
  await env.DB.prepare(
    "INSERT INTO settings(key, value) VALUES ('cny_per_usd', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).bind(rate.toFixed(2)).run();
  return redirect("/yc.php?rate_saved=1");
}

async function adminRoute(request, env, url) {
  if (request.method === "POST" && url.pathname === "/yc.php/login") return login(request, env);
  const session = await currentSession(request, env);
  if(session && url.pathname.startsWith("/yc.php/products/"))session.imagePrefs=await getSettings(env.DB);
  if (!session) return signInPage(env);
  if (request.method === "POST" && url.pathname === "/yc.php/logout") {
    const form = await request.formData();
    if (!csrfValid(form, session)) return new Response("Invalid CSRF token", { status: 403 });
    return redirect("/yc.php", { "Set-Cookie": clearSessionCookie() });
  }
  if (request.method === "POST" && url.pathname === "/yc.php/products/save") return saveProductRequest(request, env, session);
  if (request.method === "POST" && url.pathname === "/yc.php/settings/currency") return saveCurrencyRate(request, env, session);
  const deleteMatch = url.pathname.match(/^\/yc\.php\/products\/(\d+)\/delete$/);
  if (request.method === "POST" && deleteMatch) return deleteProductRequest(request, env, session, Number(deleteMatch[1]));
  const categories = await getCategories(env.DB, true);
  if(url.pathname==="/yc.php" && url.searchParams.get("view")!=="content" && !["q","page","saved","deleted","rate_saved","rate_error"].some(k=>url.searchParams.has(k))) return deskPage(request,env.DB,url,session,categories);
  if(url.pathname==="/yc.php"||url.pathname.startsWith("/yc.php/products"))return contentRoute(request,env.DB,url,session,categories);
  return adminHtml(renderErrorPage(404, "Page not found", DEFAULT_SETTINGS), 404);
}

async function sitemap(env, origin) {
  const [categories, products] = await Promise.all([
    env.DB.prepare("SELECT slug FROM categories WHERE enabled = 1 AND parent_id = 1 ORDER BY id").all(),
    env.DB.prepare("SELECT p.id, p.updated_at, c.slug FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.status = 1 ORDER BY p.id").all(),
  ]);
  const urls = [
    `<url><loc>${origin}/</loc></url>`,
    `<url><loc>${origin}/AllProducts/</loc></url>`,
    ...Object.keys(SEO_GUIDES).map((pathname) => `<url><loc>${origin}${pathname}</loc><lastmod>2026-09-02</lastmod></url>`),
    ...(categories.results || []).map((row) => `<url><loc>${origin}/${row.slug}/</loc></url>`),
    ...(products.results || []).map((row) => `<url><loc>${origin}/${row.slug || "AllProducts"}/${row.id}.html</loc><lastmod>${new Date(Number(row.updated_at || 0) * 1000).toISOString().slice(0, 10)}</lastmod></url>`),
  ];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}

async function publicRoute(request, env, ctx, url) {
  const origin = url.origin;
  const settings = { ...DEFAULT_SETTINGS, ...await getSettings(env.DB) };
  if (url.pathname === "/robots.txt") {
    return new Response(`User-agent: *\nAllow: /\nDisallow: /yc.php\nSitemap: ${origin}/sitemap.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  if (url.pathname === "/sitemap.xml") return sitemap(env, origin);
  if (url.pathname === "/index.php") return permanentRedirect(`${origin}/`);
  if (url.pathname === "/") {
    const [categories, latest] = await Promise.all([
      getCategories(env.DB),
      listProducts(env.DB, { pageSize: 24 }),
    ]);
    return html(renderHome({ settings, categories, products: latest.products, origin }));
  }
  const guide = SEO_GUIDES[url.pathname];
  if (guide) return html(renderSeoGuide({ settings, guide, origin, pathname: url.pathname }));
  const productMatch = url.pathname.match(/^\/(?:AllProducts\/)?(?:[A-Za-z0-9-]+\/)?(\d+)\.html$/i);
  if (productMatch) {
    const product = await getProduct(env.DB, Number(productMatch[1]));
    if (!product) return html(renderErrorPage(404, "Product not found", settings), 404);
    const canonicalPath = `/${String(product.category_slug || "AllProducts").replace(/[^a-z0-9-]/gi, "") || "AllProducts"}/${Number(product.id)}.html`;
    if (url.pathname !== canonicalPath) return permanentRedirect(`${origin}${canonicalPath}`);
    if (ctx?.waitUntil) ctx.waitUntil(env.DB.prepare("UPDATE products SET views = views + 1 WHERE id = ?").bind(product.id).run());
    const related = await relatedProducts(env.DB, product);
    return html(renderProductDetail({ settings, product, related, origin }));
  }
  const cleanPath = url.pathname.replace(/^\/+|\/+$/g, "");
  const segments = cleanPath.split("/").filter(Boolean);
  const categories = await getCategories(env.DB);
  let currentCategory = null;
  if (segments[0]?.toLowerCase() === "allproducts" && segments[1]) currentCategory = categories.find((item) => Number(item.parent_id) === 1 && item.slug.toLowerCase() === segments[1].toLowerCase());
  else if (segments.length === 1 && segments[0]?.toLowerCase() !== "allproducts") currentCategory = categories.find((item) => Number(item.parent_id) === 1 && item.slug.toLowerCase() === segments[0].toLowerCase());
  const isList = cleanPath.toLowerCase() === "allproducts" || Boolean(currentCategory);
  if (isList) {
    const canonicalPath = currentCategory ? `/${currentCategory.slug}/` : "/AllProducts/";
    if (url.pathname !== canonicalPath) return permanentRedirect(`${origin}${canonicalPath}${url.search}`);
    const page = integer(url.searchParams.get("page"), 1, 1, 100000);
    const query = String(url.searchParams.get("q") || url.searchParams.get("keywords") || "").trim().slice(0, 100);
    const sort = ["new", "click", "price"].includes(url.searchParams.get("sort")) ? url.searchParams.get("sort") : "new";
    const pageSize = 60;
    const result = await listProducts(env.DB, { categoryId: Number(currentCategory?.id || 0), query, sort, page, pageSize });
    return html(renderProductList({ settings, categories, currentCategory, products: result.products, total: result.total, page, pageSize, query, sort, origin, pathname: url.pathname }));
  }
  if (url.pathname === "/video" || url.pathname === "/video/") return redirect("https://chromewebstore.google.com/detail/risk-reminder-remover/afgegfoedkeffjkkkjkbpnegceleakeo");
  return html(renderErrorPage(404, "Page not found", settings), 404);
}

let init;
async function initialize(db){
 const version=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='product_fields'").first()
 if(version&&await db.prepare("SELECT id FROM owner WHERE id=1").first())return
 await db.batch(schema.map(q=>db.prepare(q)));
 await db.prepare("INSERT OR IGNORE INTO owner(id,secret) VALUES(1,?)").bind(randomToken(32)).run()
}
async function signInPage(env,error=""){
 const code=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000)
 const stamp=Date.now().toString()
 const proof=bytesToHex(await hmac(env.SESSION_SECRET,stamp+":"+code))
 const setupProof=env.ADMIN_PASSWORD_HASH||!env.ACTIVATION_SHA256?"":bytesToHex(await hmac(env.ACTIVATION_SHA256.trim().toLowerCase(),"activation:"+stamp))
 return adminHtml(renderLogin({error,configured:!!env.ADMIN_PASSWORD_HASH,code,stamp,proof,setupProof}),error?400:200)
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if(url.hostname==="www.kakobuysheetgo.com" || url.hostname==="kakobuysheetgo.com" && url.protocol!=="https:"){
      url.hostname="kakobuysheetgo.com";url.protocol="https:"
      return Response.redirect(url.href,308)
    }
    try {
      if(Object.hasOwn(resources,url.pathname)){
        const [mime,data]=resources[url.pathname]
        return new Response(Uint8Array.from(atob(data),x=>x.charCodeAt(0)),{headers:{"Content-Type":mime,"Cache-Control":"private, max-age=300"}})
      }
      if(url.pathname.startsWith("/media/"))return serveStoredImage(env,url.pathname)
      await (init??=initialize(env.DB).catch(e=>{init=null;throw e}))
      if(url.pathname==="/yc.php"||url.pathname.startsWith("/yc.php/")){
        if(request.method==="POST" && request.headers.get("Origin") && request.headers.get("Origin")!==url.origin)return new Response("Denied",{status:403})
        const owner=await env.DB.prepare("SELECT * FROM owner WHERE id=1").first()
        return await adminRoute(request,{DB:env.DB,ACTIVATION_SHA256:env.ACTIVATION_SHA256,ADMIN_USERNAME:'admin',ADMIN_PASSWORD_HASH:owner.password_hash,SESSION_SECRET:owner.secret},url)
      }
      if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
      return await publicRoute(request, env, ctx, url);
    } catch (error) {
      console.error("Request failed", error);
      if (url.pathname === "/yc.php" || url.pathname.startsWith("/yc.php/")) {
        return adminHtml(renderLogin({ error: "服务暂时不可用，请稍后重试。" }), 500);
      }
      return html(renderErrorPage(500, "The site is temporarily unavailable", DEFAULT_SETTINGS), 500);
    }
  },
};
