create table if not exists parts (
  id bigint generated always as identity primary key,
  name text not null,
  price numeric(12, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists service_orders (
  id bigint generated always as identity primary key,
  serial_number text not null,
  equipment_type text not null,
  equipment_subtype text not null,
  accessories text not null default '',
  service_type text not null,
  client_name text not null,
  client_cnpj text not null default '',
  quote_number text not null default '',
  responsible_phone text not null default '',
  problem_description text not null default '',
  solution_notes text not null default '',
  signature_data text,
  pickup_name text not null default '',
  pickup_rg text not null default '',
  pickup_date text not null default '',
  delivery_name text not null default '',
  delivery_rg text not null default '',
  delivery_date text not null default '',
  status text not null default 'aberta',
  labor_description text not null default '',
  labor_amount numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_parts (
  id bigint generated always as identity primary key,
  order_id bigint not null references service_orders(id) on delete cascade,
  part_id bigint references parts(id) on delete set null,
  part_name text not null,
  part_price numeric(12, 2) not null,
  quantity integer not null default 1
);

alter table parts enable row level security;
alter table service_orders enable row level security;
alter table order_parts enable row level security;

insert into parts (name, price)
select v.name, v.price
from (
  values
    ('Fonte 12V 3A', 89.90),
    ('Leitor biométrico', 320.00),
    ('Placa controladora', 450.00),
    ('Display LCD 2.4"', 75.50),
    ('Cabo RJ45 3m', 25.00),
    ('Sensor facial', 580.00),
    ('Rolamento catraca', 42.00),
    ('Mola retorno', 18.50)
) as v(name, price)
where not exists (select 1 from parts);

alter table service_orders
  add column if not exists labor_description text not null default '';

alter table service_orders
  add column if not exists labor_amount numeric(12, 2) not null default 0;
