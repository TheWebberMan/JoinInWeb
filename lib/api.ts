// Lille fetch-wrapper til backenden. Alle kald går til /api/*, som Next proxier
// videre til NestJS (se rewrites i next.config.ts).

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
};

export async function api<T>(path: string, { method = "GET", body, token }: RequestOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Kan ikke få forbindelse til serveren.", 0);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    throw new ApiError(errorMessage(res.status, data), res.status);
  }
  return data as T;
}

// NestJS sender fejl som { message: string | string[], error, statusCode }
function errorMessage(status: number, data: unknown): string {
  if (data && typeof data === "object" && "message" in data) {
    const msg = (data as { message: unknown }).message;
    if (Array.isArray(msg)) return msg.join(", ");
    if (typeof msg === "string" && msg !== "Internal server error") return msg;
  }
  if (status >= 500) return "Serveren svarer ikke. Kører JoinInNESTJS på port 3009?";
  if (status === 401) return "Du skal være logget ind.";
  if (status === 403) return "Du har ikke adgang til dette.";
  return `Noget gik galt (${status}).`;
}
