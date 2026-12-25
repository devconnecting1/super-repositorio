-- Etapas e origens de cada empresa. Sem nada gravado, valem as do segmento (src/data/segments.ts).
alter table public.companies
  add column stages jsonb check (stages is null or (jsonb_typeof(stages) = 'array' and jsonb_array_length(stages) between 2 and 8)),
  add column origins jsonb check (origins is null or (jsonb_typeof(origins) = 'array' and jsonb_array_length(origins) between 1 and 12));
grant update (stages, origins) on public.companies to authenticated;

-- Renomear leva junto quem já estava na etapa ou veio da origem. Cada campo muda num comando só,
-- para que uma troca de nomes entre duas etapas não misture as pessoas.
create function public.save_pipeline(new_stages jsonb, new_origins jsonb, stage_renames jsonb, origin_renames jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  company uuid := (
    select m.company_id from public.company_members m where m.user_id = (select auth.uid()) and m.role = 'owner'
  );
begin
  if company is null then
    raise exception 'só o dono da conta muda as etapas';
  end if;
  update public.companies set stages = new_stages, origins = new_origins where id = company;
  update public.clients set stage = stage_renames ->> stage where company_id = company and stage_renames ? stage;
  update public.clients set origin = origin_renames ->> origin where company_id = company and origin_renames ? origin;
end;
$$;

revoke all on function public.save_pipeline(jsonb, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.save_pipeline(jsonb, jsonb, jsonb, jsonb) to authenticated;
