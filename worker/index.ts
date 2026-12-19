export interface Env {
  ASSETS: {
    fetch(request: Request | URL | string): Promise<Response>;
  };
  CURSEFORGE_API_KEY?: string;
}

const CURSEFORGE_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key",
};

const DOWNLOAD_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(body: unknown, status: number, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CURSEFORGE_CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

async function handleCurseforgeProxy(request: Request, url: URL, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: CURSEFORGE_CORS_HEADERS });
  }

  const apiKey = env.CURSEFORGE_API_KEY;
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          "CurseForge API key is not configured on the server. Please set CURSEFORGE_API_KEY in Cloudflare Workers Secrets.",
      },
      500
    );
  }

  try {
    const searchParams = new URLSearchParams(url.searchParams);

    // Extract endpoint: either from query param (?endpoint=v1/mods/search) or parsed from URL path
    let targetPath = searchParams.get("endpoint") || "";
    searchParams.delete("endpoint");

    if (!targetPath) {
      targetPath = url.pathname.replace(/^\/api\/curseforge\/?/, "");
    }

    if (!targetPath) {
      return jsonResponse({ error: "Missing CurseForge endpoint path" }, 400);
    }

    if (!targetPath.startsWith("/")) {
      targetPath = `/${targetPath}`;
    }

    const searchParamsString = searchParams.toString();
    const upstreamUrl = `https://api.curseforge.com${targetPath}${searchParamsString ? `?${searchParamsString}` : ""}`;

    const headers = new Headers({
      "x-api-key": apiKey,
      Accept: "application/json",
      "User-Agent": "MODPKG-Proxy/1.0",
    });

    const fetchOptions: RequestInit = {
      method: request.method,
      headers,
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      const bodyText = await request.text();
      if (bodyText) {
        headers.set("Content-Type", request.headers.get("content-type") || "application/json");
        fetchOptions.body = bodyText;
      }
    }

    const upstreamRes = await fetch(upstreamUrl, fetchOptions);
    const data = await upstreamRes.text();

    return new Response(data, {
      status: upstreamRes.status,
      headers: {
        "Content-Type": upstreamRes.headers.get("content-type") || "application/json",
        ...CURSEFORGE_CORS_HEADERS,
      },
    });
  } catch (err) {
    console.error("CurseForge proxy error:", err);
    const message = err instanceof Error ? err.message : "Internal server error in CurseForge proxy";
    return jsonResponse({ error: message }, 500);
  }
}

async function handleDownloadProxy(request: Request, url: URL): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: DOWNLOAD_CORS_HEADERS });
  }

  const targetUrl = url.searchParams.get("url");
  if (!targetUrl) {
    return new Response("Missing 'url' parameter", {
      status: 400,
      headers: DOWNLOAD_CORS_HEADERS,
    });
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      redirect: "follow",
    });

    if (!upstream.ok) {
      return new Response(`Upstream returned ${upstream.status}`, {
        status: upstream.status,
        headers: DOWNLOAD_CORS_HEADERS,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
        ...DOWNLOAD_CORS_HEADERS,
      },
    });
  } catch (err) {
    console.error("Download proxy error:", err);
    const message = err instanceof Error ? err.message : "Download proxy error";
    return new Response(message, {
      status: 500,
      headers: DOWNLOAD_CORS_HEADERS,
    });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/curseforge" || url.pathname.startsWith("/api/curseforge/")) {
      return handleCurseforgeProxy(request, url, env);
    }

    if (url.pathname === "/api/download-proxy" || url.pathname.startsWith("/api/download-proxy/")) {
      return handleDownloadProxy(request, url);
    }

    if (url.pathname.startsWith("/api/")) {
      return jsonResponse({ error: "API route not found" }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
