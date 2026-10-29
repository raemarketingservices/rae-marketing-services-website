export async function api<T = any>(path: string, method = 'GET', body?: unknown, token?: string | null): Promise<T> {
  const headers: Record<string,string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/${path}`, {method,credentials:'same-origin',headers,body:body instanceof FormData ? body : body===undefined ? undefined : JSON.stringify(body)});
  const data: any = await response.json().catch(()=>({error:'El servidor no está disponible.'}));
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación.');
  return data;
}
export function reportError(error: unknown) {
  window.dispatchEvent(new CustomEvent('rae-error',{detail:error instanceof Error?error.message:'No se pudo guardar.'}));
}
