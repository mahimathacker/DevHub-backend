import { Request, Response } from "express";
import {
  CookieOptions,
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";

import { cookieOptions } from "./constants";
import { env } from '../utils/env'


if (!env.SUPABASE_URL || !env.SUPABASE_KEY) {
  throw new Error('Missing Supabase credentials');
}


export const createSupabaseClient = (
  context: { req: Request; res: Response },
  { supabaseUrl = env.SUPABASE_URL, supabaseKey = env.SUPABASE_KEY } = {}
) => {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase credentials');
  }

  const cookies = parseCookieHeader(context.req.headers.cookie ?? "");

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookies.map(cookie => ({
          name: cookie.name,
          value: cookie.value || ""
        }));
      },
      setAll(
        cookiesToSet: { name: string; value: string; options?: CookieOptions }[]
      ) {
        if (context.res.headersSent) {
          console.warn("Attempted to set cookies after response was sent.");
          return;
        }

        cookiesToSet.forEach(({ name, value, options }) => {
          const cookieValue = serializeCookieHeader(name, value, { ...cookieOptions, ...options });
          console.log(`Setting cookie: ${name}`);
          context.res.appendHeader("Set-Cookie", cookieValue);
        });
      },
    },
  });
};