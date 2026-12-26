// A API de administração do Supabase, só o que o SIGRA usa para criar o projeto de cada cliente.
const API = "https://api.supabase.com/v1";

export interface NewProject {
  name: string;
  organization_slug: string;
  db_pass: string;
  region_selection: { type: "specific"; code: "sa-east-1" };
  desired_instance_size: "micro" | "small";
}

export function managementApi(token: string, fetcher: typeof fetch = fetch) {
  async function call<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetcher(`${API}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`Supabase ${response.status}: ${text.slice(0, 200)}`);
    return (text ? JSON.parse(text) : null) as T;
  }

  return {
    organizations: () => call<{ id: string; slug?: string; name: string }[]>("/organizations"),
    organization: (slug: string) => call<{ plan?: string }>(`/organizations/${slug}`),
    projects: (slug: string) =>
      call<{ projects: { ref: string; name: string; status: string }[] }>(`/organizations/${slug}/projects?limit=100`),
    createOrganization: (name: string) => call<{ slug?: string; id: string }>("/organizations", { name }),
    createProject: (project: NewProject) => call<{ ref?: string; id: string }>("/projects", project),
    health: (ref: string) =>
      call<{ name: string; status: string }[]>(
        `/projects/${ref}/health?services=db&services=auth&services=rest&services=storage`,
      ),
    migrations: (ref: string) => call<{ version: string; name?: string }[]>(`/projects/${ref}/database/migrations`),
    migrate: (ref: string, name: string, query: string) =>
      call<unknown>(`/projects/${ref}/database/migrations`, { name, query }),
  };
}

export type ManagementApi = ReturnType<typeof managementApi>;
