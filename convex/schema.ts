import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export const orderStatus = v.union(
  v.literal("pending"),
  v.literal("paid"),
  v.literal("processing"),
  v.literal("shipped"),
  v.literal("delivered"),
  v.literal("cancelled"),
);

export default defineSchema({
  ...authTables,

  categories: defineTable({
    name: v.string(),
    slug: v.string(),
    icon: v.optional(v.string()), // lucide icon key shown when there is no image
    imageId: v.optional(v.id("_storage")),
    order: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"]),

  products: defineTable({
    name: v.string(),
    slug: v.string(),
    description: v.string(),
    price: v.number(), // Naira, whole number
    compareAtPrice: v.optional(v.number()), // old price → shows discount
    categoryId: v.id("categories"),
    images: v.array(v.id("_storage")),
    variants: v.array(
      v.object({
        id: v.string(),
        size: v.optional(v.string()),
        color: v.optional(v.string()),
        stock: v.number(),
        price: v.optional(v.number()),
      }),
    ),
    stock: v.number(), // used when there are no variants
    featured: v.boolean(),
    status: v.union(v.literal("draft"), v.literal("published")),
    sold: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_status", ["status"])
    .index("by_category_status", ["categoryId", "status"])
    .index("by_featured_status", ["featured", "status"])
    .searchIndex("search_name", { searchField: "name", filterFields: ["status"] }),

  customers: defineTable({
    email: v.string(),
    name: v.string(),
    phone: v.string(),
    orderCount: v.number(),
    totalSpent: v.number(),
  })
    .index("by_email", ["email"]),

  orders: defineTable({
    orderNumber: v.string(),
    reference: v.string(), // Paystack reference
    customerId: v.id("customers"),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    address: v.string(),
    state: v.string(),
    lga: v.string(),
    notes: v.optional(v.string()),
    items: v.array(
      v.object({
        productId: v.id("products"),
        variantId: v.optional(v.string()),
        name: v.string(),
        variantLabel: v.optional(v.string()),
        price: v.number(),
        qty: v.number(),
        imageId: v.optional(v.id("_storage")),
      }),
    ),
    subtotal: v.number(),
    deliveryFee: v.number(),
    discount: v.number(),
    total: v.number(),
    couponCode: v.optional(v.string()),
    status: orderStatus,
    paidAt: v.optional(v.number()),
    paystackTransactionId: v.optional(v.string()),
    stockDeducted: v.boolean(),
    stockIssue: v.optional(v.boolean()),
  })
    .index("by_orderNumber", ["orderNumber"])
    .index("by_reference", ["reference"])
    .index("by_status", ["status"])
    .index("by_customer", ["customerId"]),

  deliveryRates: defineTable({
    state: v.string(),
    fee: v.number(),
  }).index("by_state", ["state"]),

  settings: defineTable({
    key: v.string(), // always "main"
    storeName: v.string(),
    logoId: v.optional(v.id("_storage")),
    email: v.string(),
    phone: v.string(),
    whatsapp: v.string(), // international format, digits only e.g. 2348012345678
    address: v.string(),
    bannerText: v.string(),
    defaultDeliveryFee: v.number(),
    freeDeliveryThreshold: v.number(), // 0 = disabled
    instagram: v.optional(v.string()),
  }).index("by_key", ["key"]),

  coupons: defineTable({
    code: v.string(), // stored uppercase
    type: v.union(v.literal("percent"), v.literal("fixed")),
    value: v.number(),
    minSubtotal: v.optional(v.number()),
    maxUses: v.optional(v.number()),
    usedCount: v.number(),
    expiresAt: v.optional(v.number()),
    active: v.boolean(),
  }).index("by_code", ["code"]),

  banners: defineTable({
    kind: v.union(
      v.literal("hero"), // large rotating banner
      v.literal("card"), // the three big cards under the headline
      v.literal("slide"), // full-width slideshow at the very top
      v.literal("spotlight"), // "Product of the month" section
      v.literal("side"), // (first design) small banner next to hero
      v.literal("promo"), // 3-up promo row
      v.literal("mosaic"), // 4-up mosaic (big, 2 stacked, tall)
      v.literal("wide"), // full-width banner
    ),
    title: v.string(),
    subtitle: v.string(),
    cta: v.string(),
    note: v.optional(v.string()), // spotlight: price line
    link: v.string(),
    theme: v.string(), // gradient key, see lib/banner-themes.ts
    imageId: v.optional(v.id("_storage")),
    order: v.number(),
    active: v.boolean(),
  }).index("by_kind", ["kind", "order"]),
});
