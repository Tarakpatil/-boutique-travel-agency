/* global fetch, console, process */

type JsonRecord = Record<string, unknown>;

const apiBase = process.env.E2E_API_BASE_URL ?? 'http://localhost:8080';

async function fetchJson(url: string, init?: RequestInit): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, init);
  const text = await response.text();
  let body: unknown = text;
  try {
    body = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    // keep text body
  }
  return { status: response.status, body };
}

function asRecord(value: unknown): JsonRecord | null {
  return typeof value === 'object' && value !== null ? (value as JsonRecord) : null;
}

async function checkHealth(): Promise<void> {
  const candidates = [`${apiBase}/actuator/health`, `${apiBase}/api/v1/actuator/health`];
  let lastError: string | null = null;
  for (const url of candidates) {
    try {
      const result = await fetchJson(url);
      if (result.status >= 200 && result.status < 300) {
        console.log(`[e2e setup] Backend health OK: ${url}`);
        return;
      }
      lastError = `${url} returned ${result.status}`;
    } catch (error) {
      lastError = `${url} failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
  throw new Error(
    `[e2e setup] Backend is not reachable. Start the backend before running E2E tests. Last error: ${lastError ?? 'unknown'}`,
  );
}

async function checkCatalog(): Promise<void> {
  const url = `${apiBase}/api/v1/tours?page=0&size=1`;
  try {
    const result = await fetchJson(url);
    if (result.status >= 200 && result.status < 300) {
      const body = asRecord(result.body);
      const content = body?.content;
      const count = Array.isArray(content) ? content.length : undefined;
      console.log(
        `[e2e setup] Catalog reachable (${url}). Sample items returned: ${count ?? 'unknown'}.`,
      );
      return;
    }
    console.warn(`[e2e setup] Catalog check returned ${result.status} from ${url}. Tests may rely on seeded data.`);
  } catch (error) {
    console.warn(
      `[e2e setup] Catalog check failed (${error instanceof Error ? error.message : String(error)}). Tests may rely on seeded data.`,
    );
  }
}

async function checkAdminLogin(): Promise<void> {
  const email = process.env.E2E_ADMIN_EMAIL ?? 'admin@wayfarertrails.test';
  const password = process.env.E2E_ADMIN_PASSWORD ?? 'Admin@12345';
  const url = `${apiBase}/api/v1/auth/login`;
  try {
    const result = await fetchJson(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (result.status === 200) {
      console.log(`[e2e setup] Admin seed/login check OK for ${email}.`);
      return;
    }
    console.warn(
      `[e2e setup] Admin login check returned ${result.status}. Ensure seed data is loaded (default admin: ${email}).`,
    );
  } catch (error) {
    console.warn(
      `[e2e setup] Admin login check failed (${error instanceof Error ? error.message : String(error)}).`,
    );
  }
}

export default async function globalSetup(): Promise<void> {
  console.log(`[e2e setup] Using API base: ${apiBase}`);
  console.log('[e2e setup] Expecting a running backend with seed data (admin@wayfarertrails.test / Admin@12345).');
  await checkHealth();
  await checkCatalog();
  await checkAdminLogin();
  console.log('[e2e setup] Global setup complete.');
}
