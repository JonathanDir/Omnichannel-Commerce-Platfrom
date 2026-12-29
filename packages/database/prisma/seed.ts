import "dotenv/config";
import dotenv from "dotenv";
import { resolve } from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { createDatabaseClient } from "../dist/src/client.js";

dotenv.config({ path: resolve(process.cwd(), "../../.env") });

async function main() {
  const { DATABASE_URL, SEED_WORKSPACE_SLUG, SEED_WORKSPACE_NAME, SEED_OWNER_EMAIL, SEED_OWNER_NAME, SEED_OWNER_PASSWORD } = process.env;
  if (!DATABASE_URL || !SEED_WORKSPACE_SLUG || !SEED_WORKSPACE_NAME || !SEED_OWNER_EMAIL || !SEED_OWNER_NAME || !SEED_OWNER_PASSWORD) {
    throw new Error("Set DATABASE_URL and all SEED_WORKSPACE_*/SEED_OWNER_* values before running the one-time owner seed.");
  }
  if (SEED_OWNER_PASSWORD.length < 12) throw new Error("SEED_OWNER_PASSWORD must contain at least 12 characters.");

  const prisma = createDatabaseClient(DATABASE_URL);
  try {
    const tenant = await prisma.tenant.upsert({
      where: { slug: SEED_WORKSPACE_SLUG.trim().toLowerCase() },
      update: { name: SEED_WORKSPACE_NAME.trim() },
      create: { slug: SEED_WORKSPACE_SLUG.trim().toLowerCase(), name: SEED_WORKSPACE_NAME.trim() },
    });
    const pool = await prisma.stockPool.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: "MAIN" } },
      update: { name: "Stok utama", isDefault: true },
      create: { tenantId: tenant.id, code: "MAIN", name: "Stok utama", isDefault: true },
    });
    const ownerPasswordHash = hashSeedPassword(SEED_OWNER_PASSWORD);
    const owner = await prisma.user.upsert({
      where: { tenantId_email: { tenantId: tenant.id, email: SEED_OWNER_EMAIL.trim().toLowerCase() } },
      update: { name: SEED_OWNER_NAME.trim(), passwordHash: ownerPasswordHash, role: "OWNER", active: true },
      create: {
        tenantId: tenant.id,
        email: SEED_OWNER_EMAIL.trim().toLowerCase(),
        name: SEED_OWNER_NAME.trim(),
        passwordHash: ownerPasswordHash,
        role: "OWNER",
      },
    });
    await seedConfiguredUsers(prisma, tenant.id);
    if (process.env.SEED_DEMO_DATA === "true") {
      if (process.env.NODE_ENV === "production") throw new Error("SEED_DEMO_DATA is disabled in production.");
      await seedInboxDemo(prisma, tenant.id, owner.id, pool.id);
    }
    console.info(`Seeded owner workspace: ${tenant.slug}${process.env.SEED_DEMO_DATA === "true" ? " with inbox demo" : ""}`);
  } finally {
    await prisma.$disconnect();
  }
}

function hashSeedPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const digest = scryptSync(password, salt, 64, { N: 16_384, r: 8, p: 1 }).toString("hex");
  return `scrypt$${salt}$${digest}`;
}

async function seedConfiguredUsers(prisma: ReturnType<typeof createDatabaseClient>, tenantId: string) {
  const configured = [
    { prefix: "SEED_ADMIN", role: "ADMIN" as const },
    { prefix: "SEED_INVENTORY", role: "INVENTORY_STAFF" as const },
    { prefix: "SEED_CS", role: "CS_SUPERVISOR" as const },
  ];
  for (const entry of configured) {
    const email = process.env[`${entry.prefix}_EMAIL`];
    const name = process.env[`${entry.prefix}_NAME`];
    const password = process.env[`${entry.prefix}_PASSWORD`];
    if (!email && !name && !password) continue;
    if (!email || !name || !password || password.length < 12) {
      throw new Error(`${entry.prefix}_EMAIL, _NAME, dan _PASSWORD wajib lengkap; kata sandi minimal 12 karakter.`);
    }
    const passwordHash = hashSeedPassword(password);
    await prisma.user.upsert({
      where: { tenantId_email: { tenantId, email: email.trim().toLowerCase() } },
      update: { name: name.trim(), passwordHash, role: entry.role, active: true },
      create: { tenantId, email: email.trim().toLowerCase(), name: name.trim(), passwordHash, role: entry.role },
    });
  }
}

async function seedInboxDemo(prisma: ReturnType<typeof createDatabaseClient>, tenantId: string, ownerId: string, poolId: string) {
  const channels = [
    { channel: "SHOPEE" as const, displayName: "Nuansa Living Shopee", externalId: "demo-shopee" },
    { channel: "TOKOPEDIA" as const, displayName: "Nuansa Living Tokopedia", externalId: "demo-tokopedia" },
    { channel: "TIKTOK_SHOP" as const, displayName: "Nuansa Living TikTok Shop", externalId: "demo-tiktok" },
    { channel: "BLIBLI" as const, displayName: "Nuansa Living Blibli", externalId: "demo-blibli" },
  ];
  const customers = [
    { customer: "Dina Puspita", preview: "Kak, untuk warna sage masih tersedia?", product: "Sofa Modular Nara · Sage" },
    { customer: "Sarah Wijaya", preview: "Boleh minta ukuran detailnya?", product: "Kursi Makan Rumi" },
    { customer: "Farhan Akbar", preview: "Pesanan saya sudah dikirim belum ya?", product: "Meja Samping Kawa" },
    { customer: "Rani Permata", preview: "Terima kasih, barangnya sudah diterima.", product: "Lampu Lantai Sora" },
  ];
  const productFixtures = [
    { sku: "IPT-KBL-002", name: "Kabel USB-C Braided 2m", variant: "Hitam · 2 meter", onHand: 84, reserved: 17, buffer: 10 },
    { sku: "IPT-HUB-014", name: "USB-C Hub 6-in-1", variant: "Space Gray", onHand: 18, reserved: 8, buffer: 8 },
    { sku: "IPT-MSE-008", name: "Wireless Mouse Silent", variant: "Putih", onHand: 46, reserved: 9, buffer: 8 },
  ];
  const seededProducts = new Map<string, string>();

  for (let index = 0; index < channels.length; index += 1) {
    const channel = channels[index]!;
    const customer = customers[index]!;
    const store = await prisma.store.upsert({
      where: { tenantId_channel_externalId: { tenantId, channel: channel.channel, externalId: channel.externalId } },
      update: { displayName: channel.displayName, state: "MOCK_ONLY", capabilities: { source: "seed_demo", live: false } },
      create: { tenantId, ...channel, state: "MOCK_ONLY", capabilities: { source: "seed_demo", live: false } },
    });
    const conversation = await prisma.conversation.upsert({
      where: { tenantId_storeId_externalId: { tenantId, storeId: store.id, externalId: `demo-thread-${index + 1}` } },
      update: { customer: customer.customer, preview: customer.preview, status: "OPEN", unreadCount: index < 2 ? 1 : 0 },
      create: { tenantId, storeId: store.id, externalId: `demo-thread-${index + 1}`, customer: customer.customer, preview: customer.preview, status: "OPEN", unreadCount: index < 2 ? 1 : 0 },
    });
    await prisma.message.upsert({
      where: { tenantId_idempotencyKey: { tenantId, idempotencyKey: `demo-inbound-${index + 1}` } },
      update: { conversationId: conversation.id, body: customer.preview, deliveryState: "RECEIVED" },
      create: { tenantId, conversationId: conversation.id, direction: "INBOUND", body: customer.preview, deliveryState: "RECEIVED", idempotencyKey: `demo-inbound-${index + 1}` },
    });
    console.info(`Seeded demo inbox thread ${index + 1}: ${customer.product}`);
  }

  for (const fixture of productFixtures) {
    const product = await prisma.product.upsert({
      where: { tenantId_masterSku: { tenantId, masterSku: fixture.sku } },
      update: { name: fixture.name, variant: fixture.variant },
      create: { tenantId, masterSku: fixture.sku, name: fixture.name, variant: fixture.variant },
    });
    seededProducts.set(fixture.sku, product.id);
    const openingKey = `demo-opening:${fixture.sku}`;
    const openingMovement = await prisma.stockMovement.findUnique({ where: { tenantId_idempotencyKey: { tenantId, idempotencyKey: openingKey } }, select: { id: true } });
    if (!openingMovement) await prisma.stockMovement.create({ data: { tenantId, productId: product.id, poolId, type: "OPENING", quantity: fixture.onHand, reason: "Saldo awal data demo", idempotencyKey: openingKey, actorId: ownerId } });
    await prisma.stockBalance.upsert({
      where: { tenantId_poolId_productId: { tenantId, poolId, productId: product.id } },
      update: {},
      create: { tenantId, poolId, productId: product.id, onHand: fixture.onHand, reserved: fixture.reserved, buffer: fixture.buffer },
    });
    for (const channel of channels) {
      const store = await prisma.store.findUnique({ where: { tenantId_channel_externalId: { tenantId, channel: channel.channel, externalId: channel.externalId } } });
      if (!store) continue;
      await prisma.listing.upsert({
        where: { tenantId_storeId_externalId: { tenantId, storeId: store.id, externalId: `demo-listing-${fixture.sku}-${channel.channel}` } },
        update: { productId: product.id, stockPoolId: poolId, title: fixture.name, sellerSku: fixture.sku, mappedAt: new Date() },
        create: { tenantId, productId: product.id, storeId: store.id, stockPoolId: poolId, externalId: `demo-listing-${fixture.sku}-${channel.channel}`, title: fixture.name, sellerSku: fixture.sku, mappedAt: new Date() },
      });
    }
  }

  const orderFixtures = [
    { customer: "Nadya Putri", status: "PROCESSING" as const, sku: "IPT-KBL-002", total: 428000, channelIndex: 0 },
    { customer: "Rizky Ramadhan", status: "PAID" as const, sku: "IPT-HUB-014", total: 189000, channelIndex: 2 },
    { customer: "Dewi Anggraini", status: "SHIPPED" as const, sku: "IPT-MSE-008", total: 612500, channelIndex: 1 },
    { customer: "Andi Saputra", status: "PAID" as const, sku: "IPT-KBL-002", total: 275000, channelIndex: 3 },
  ];
  for (let index = 0; index < orderFixtures.length; index += 1) {
    const fixture = orderFixtures[index]!;
    const channel = channels[fixture.channelIndex]!;
    const store = await prisma.store.findUnique({ where: { tenantId_channel_externalId: { tenantId, channel: channel.channel, externalId: channel.externalId } } });
    const productId = seededProducts.get(fixture.sku);
    if (!store || !productId) continue;
    await prisma.order.upsert({
      where: { tenantId_storeId_externalId: { tenantId, storeId: store.id, externalId: `DEMO-ORDER-${index + 1}` } },
      update: { customer: fixture.customer, status: fixture.status, total: fixture.total, itemCount: 1, paymentStatus: fixture.status === "CANCELLED" ? "REFUNDED" : "PAID", paymentMethod: "Marketplace balance", shipmentStatus: fixture.status === "SHIPPED" ? "SHIPPED" : fixture.status === "CANCELLED" ? "CANCELLED" : "NOT_STARTED", trackingNumber: fixture.status === "SHIPPED" ? `JNE${index + 1}26012` : null },
      create: {
        tenantId, storeId: store.id, externalId: `DEMO-ORDER-${index + 1}`, customer: fixture.customer,
        status: fixture.status, total: fixture.total, itemCount: 1, placedAt: new Date(Date.now() - index * 60 * 60 * 1000),
        paymentStatus: fixture.status === "CANCELLED" ? "REFUNDED" : "PAID", paymentMethod: "Marketplace balance", shipmentStatus: fixture.status === "SHIPPED" ? "SHIPPED" : fixture.status === "CANCELLED" ? "CANCELLED" : "NOT_STARTED", trackingNumber: fixture.status === "SHIPPED" ? `JNE${index + 1}26012` : null,
        lines: { create: { tenant: { connect: { id: tenantId } }, product: { connect: { tenantId_id: { tenantId, id: productId } } }, title: fixture.sku, quantity: 1, unitPrice: fixture.total } },
      },
    });
    const seededOrder = await prisma.order.findUnique({ where: { tenantId_storeId_externalId: { tenantId, storeId: store.id, externalId: `DEMO-ORDER-${index + 1}` } }, select: { id: true } });
    if (seededOrder && !(await prisma.orderStatusHistory.findFirst({ where: { tenantId, orderId: seededOrder.id } }))) {
      await prisma.orderStatusHistory.create({ data: { tenantId, orderId: seededOrder.id, status: fixture.status, updatedAt: new Date(Date.now() - index * 60 * 60 * 1000) } });
    }
  }
}

void main();
