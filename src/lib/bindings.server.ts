import { env } from "cloudflare:workers";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

type AppEnv = {
  DB?: D1Database;
  STORAGE?: R2Bucket;
  BREVO_API_KEY?: string;
  MAIL_FROM_EMAIL?: string;
  MAIL_FROM_NAME?: string;
  GOOGLE_PLACES_API_KEY?: string;
  SITE_URL?: string;
};

export function bindings(): AppEnv {
  return env as unknown as AppEnv;
}
