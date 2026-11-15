import { Redis } from "@upstash/redis";
import {
  KV_REST_API_TOKEN,
  KV_REST_API_URL,
  UPSTASH_REDIS_REST_TOKEN,
  UPSTASH_REDIS_REST_URL,
} from "astro:env/server";

// Upstash's own variable names, or the Vercel KV-style ones the Marketplace may add.
const url = UPSTASH_REDIS_REST_URL ?? KV_REST_API_URL;
const token = UPSTASH_REDIS_REST_TOKEN ?? KV_REST_API_TOKEN;

/** The Upstash Redis client, or null until its env vars are set. */
export const redis = () => (url && token ? new Redis({ url, token }) : null);
