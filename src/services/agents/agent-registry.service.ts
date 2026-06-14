import { supabase3 } from "../../../integrations/supabase3/client.js";

export async function getAgents() {
  const { data, error } = await supabase3
    .from("agent_registry")
    .select("*")
    .order("name");

  if (error) throw error;

  return data ?? [];
}

export async function getAgentBySlug(slug: string) {
  const { data, error } = await supabase3
    .from("agent_registry")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) throw error;

  return data;
}
