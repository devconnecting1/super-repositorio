// Endereço e chave publicável do projeto Supabase da Prancheta. Essa chave pode ficar no
// código: quem protege os dados são as regras da migração (RLS).
// Deixar a variável vazia esconde a publicação.
export const SUPABASE_URL: string =
	import.meta.env.VITE_SUPABASE_URL ?? "https://xgpqxenssltdriezikmb.supabase.co";
export const SUPABASE_KEY: string =
	import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ILn1YQKO_fpnkg_KTcZ6BA_eQmeyj7T";
export const publishingEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);
