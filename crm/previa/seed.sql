-- Dados fictícios só para a prévia.
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-000000000001', 'marina@exemplo.example', '{"name":"Marina Duarte","company":"Imobiliária Ipê"}');

select company_id as c from public.company_members where user_id = '00000000-0000-4000-8000-000000000001' \gset
update public.companies set segment = 'imobiliaria' where id = :'c';

insert into public.clients (company_id, name, phone, stage, origin, detail, created_at) values
  (:'c', 'Juliana Castro', '(00) 90000-0001', 'Interesse', 'Instagram', 'Sala comercial', now() - interval '2 days'),
  (:'c', 'Diego Farias', '(00) 90000-0002', 'Contrato', 'WhatsApp', 'Kitnet mobiliada', now() - interval '40 days'),
  (:'c', 'Thiago Barbosa', '(00) 90000-0003', 'Proposta', 'Indicação', 'Casa com quintal', now() - interval '12 days'),
  (:'c', 'Camila Rocha', '(00) 90000-0004', 'Visita', 'Instagram', 'Apartamento de 2 quartos', now() - interval '5 days'),
  (:'c', 'Bruno Teixeira', '(00) 90000-0005', 'Interesse', 'Site ou Google', 'Apartamento de 2 quartos', now() - interval '70 days');

insert into public.records (company_id, kind, name, detail, status, value, deal, created_at) values
  (:'c', 'imoveis', 'Casa com quintal', 'Jardim das Acácias · 3 quartos', 'Disponível', 320000, 'venda', now() - interval '60 days'),
  (:'c', 'imoveis', 'Apartamento de 2 quartos', 'Vila Serena', 'Disponível', 1800, 'aluguel', now() - interval '30 days'),
  (:'c', 'imoveis', 'Kitnet mobiliada', 'Parque das Águas', 'Alugado', 900, 'aluguel', now() - interval '90 days'),
  (:'c', 'imoveis', 'Terreno de 200 m²', 'Jardim das Acácias', 'Vendido', 95000, 'venda', now() - interval '80 days'),
  (:'c', 'contratos', 'Diego Farias', 'Kitnet mobiliada', 'Ativo', 900, 'aluguel', now() - interval '35 days'),
  (:'c', 'contratos', 'Patrícia Lemos', 'Terreno de 200 m²', 'Encerrado', 95000, 'venda', now() - interval '45 days'),
  (:'c', 'contratos', 'Aline Siqueira', 'Apartamento de 2 quartos', 'Em assinatura', 1800, 'aluguel', now() - interval '1 day');

insert into public.events (company_id, kind, subject, person, starts_at) values
  (:'c', 'visitas', 'Casa com quintal', 'Thiago Barbosa', date_trunc('day', now()) + interval '1 day 13 hours'),
  (:'c', 'visitas', 'Apartamento de 2 quartos', 'Camila Rocha', date_trunc('day', now()) + interval '3 days 17 hours'),
  (:'c', 'visitas', 'Apartamento de 2 quartos', 'Bruno Teixeira', now() - interval '20 days');

insert into public.tasks (company_id, title, due_date) values
  (:'c', 'Pedir documentos para a Aline', (now() + interval '1 day')::date),
  (:'c', 'Tirar fotos da casa do Jardim das Acácias', (now() + interval '4 days')::date),
  (:'c', 'Renovar o anúncio do apartamento', null);
