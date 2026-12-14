/* eslint-disable */
/**
 * Generated `api` utility. (Regenerated automatically by `npx convex dev`.)
 */
import type { ApiFromModules, FilterApi, FunctionReference } from "convex/server";
import type * as admin from "../admin.js";
import type * as auth from "../auth.js";
import type * as auth_config from "../auth.config.js";
import type * as banners from "../banners.js";
import type * as categories from "../categories.js";
import type * as coupons from "../coupons.js";
import type * as customers from "../customers.js";
import type * as delivery from "../delivery.js";
import type * as home from "../home.js";
import type * as http from "../http.js";
import type * as lib from "../lib.js";
import type * as orders from "../orders.js";
import type * as payments from "../payments.js";
import type * as products from "../products.js";
import type * as seed from "../seed.js";
import type * as settings from "../settings.js";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  auth: typeof auth;
  'auth.config': typeof auth_config;
  banners: typeof banners;
  categories: typeof categories;
  coupons: typeof coupons;
  customers: typeof customers;
  delivery: typeof delivery;
  home: typeof home;
  http: typeof http;
  lib: typeof lib;
  orders: typeof orders;
  payments: typeof payments;
  products: typeof products;
  seed: typeof seed;
  settings: typeof settings;
}>;

export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;
export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;
export declare const components: {};
