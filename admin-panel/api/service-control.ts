import type { VercelRequest, VercelResponse } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";

const EDGE_CONFIG_ID = process.env.EDGE_CONFIG_ID || "";
const VERCEL_ACCESS_TOKEN = process.env.VERCEL_ACCESS_TOKEN || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const MAIN_APP_ORIGIN = "https://prateekpublic.vercel.app";

function cors(req: VercelRequest, res: VercelResponse) {
  const origin = req.headers.origin;
  if (origin === MAIN_APP_ORIGIN || origin === "https://service-control-admin.vercel.app" || (origin?.startsWith("https://prateekpublic-") && origin.endsWith(".vercel.app"))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

async function readPaused(): Promise<boolean> {
  if (!EDGE_CONFIG_ID || !VERCEL_ACCESS_TOKEN) throw new Error("Server configuration missing");
  const response = await fetch(`https://api.vercel.com/v1/edge-config/${EDGE_CONFIG_ID}/items?slug=coaderx9-1950`, {
    headers: { Authorization: `Bearer ${VERCEL_ACCESS_TOKEN}` },
  });
  if (!response.ok) {
    const errorDetails = await response.text();
    console.error("Edge Config read failed:", response.status, errorDetails);
    throw new Error(`Could not read service status (HTTP ${response.status})`);
  }
  const data = await response.json() as { items?: Array<{ key: string; value: unknown }> };
  const item = data.items?.find((entry) => entry.key === "servicePaused");
  return item ? item.value !== false : true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method === "GET") {
    try {
      const paused = await readPaused();
      res.setHeader("Cache-Control", "no-store, max-age=0");
      return res.status(200).json({ paused });
    } catch (error) {
      console.error("Service status read failed:", error);
      return res.status(503).json({ error: "Service status unavailable" });
    }
  }

  if (req.method === "POST") {
    if (!ADMIN_PASSWORD || !VERCEL_ACCESS_TOKEN || !EDGE_CONFIG_ID) {
      return res.status(503).json({ error: "Admin panel is not configured yet." });
    }
    const suppliedPassword = typeof req.body?.password === "string" ? req.body.password : "";
    if (!safeEqual(suppliedPassword, ADMIN_PASSWORD)) {
      return res.status(401).json({ error: "Incorrect password." });
    }
    if (typeof req.body?.paused !== "boolean") {
      return res.status(400).json({ error: "A valid service status is required." });
    }

    const desiredPaused = req.body.paused;
    try {
      const response = await fetch(`https://api.vercel.com/v1/edge-config/${EDGE_CONFIG_ID}/items?slug=coaderx9-1950`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${VERCEL_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: [{ operation: "upsert", key: "servicePaused", value: desiredPaused }],
        }),
      });
      const responseText = await response.text();
      if (!response.ok) {
        console.error("Service status save failed:", response.status, responseText);
        return res.status(502).json({ error: `Vercel could not save the status (HTTP ${response.status}).` });
      }

      // Do not tell the dashboard that the switch worked until the stored value
      // has been read back and matches the requested state.
      const savedPaused = await readPaused();
      if (savedPaused !== desiredPaused) {
        console.error("Service status verification mismatch:", { desiredPaused, savedPaused, responseText });
        return res.status(502).json({ error: "Vercel accepted the update, but the saved status did not change. Please check the Vercel access-token permissions." });
      }

      res.setHeader("Cache-Control", "no-store, max-age=0");
      return res.status(200).json({ success: true, paused: savedPaused });
    } catch (error) {
      console.error("Service status update/verification failed:", error);
      return res.status(502).json({ error: "Could not verify the saved service status. Please try again." });
    }
  }

  res.setHeader("Allow", "GET, POST, OPTIONS");
  return res.status(405).json({ error: "Method not allowed." });
}
