// Sobe o Supabase de mentira com uma imobiliária de exemplo: dono, interessados e imóveis.
import { createUser, db, start } from "./supabase-falso.mjs";

const owner = await createUser("marina@ipe.example", "senha-de-teste", { name: "Marina Duarte", company: "Imobiliária Ipê" });
const { rows } = await db.query("select company_id from public.company_members where user_id = $1", [owner]);
const company = rows[0].company_id;
await db.query("update public.companies set segment = 'imobiliaria', team_size = 'ate-5' where id = $1", [company]);
await db.query(
  `insert into public.clients (company_id, name, phone, stage, origin, detail, responsible_id)
   select $1, n, p, s, o, d, $2 from (values
     ('Camila Rocha', '(00) 90000-0001', 'Novo contato', 'Instagram', 'Apartamento de 2 quartos'),
     ('Bruno Teixeira', '(00) 90000-0002', 'Visita marcada', 'Portal de imóveis', 'Casa com quintal'),
     ('Larissa Nogueira', '(00) 90000-0003', 'Proposta', 'Indicação', 'Sala comercial')
   ) as v(n, p, s, o, d)`,
  [company, owner],
);
await db.query(
  `insert into public.records (company_id, kind, name, detail, status, value, deal) values
     ($1, 'imoveis', 'Apartamento na Rua das Acácias', '2 quartos, 1 vaga', 'Disponível', 320000, 'venda'),
     ($1, 'imoveis', 'Casa no Jardim Alvorada', '3 quartos, quintal', 'Disponível', 2400, 'aluguel')`,
  [company],
);
await start();
