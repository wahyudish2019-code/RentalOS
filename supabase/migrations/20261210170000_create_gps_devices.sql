-- GPS tracker registry for RentalOS.
-- Credentials for Traccar stay in server-side environment variables; never store them here.
create table if not exists public.gps_devices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  vehicle_id uuid not null,
  provider text not null default 'traccar' check (provider in ('traccar')),
  device_identifier text not null check (length(trim(device_identifier)) between 1 and 120),
  display_name text,
  is_active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gps_devices_provider_identifier_key unique (provider, device_identifier),
  constraint gps_devices_vehicle_tenant_fkey
    foreign key (vehicle_id, tenant_id)
    references public.vehicles(id, tenant_id)
    on delete cascade
);

create index if not exists gps_devices_tenant_active_idx
  on public.gps_devices(tenant_id, is_active);

create index if not exists gps_devices_vehicle_idx
  on public.gps_devices(vehicle_id, tenant_id);

alter table public.gps_devices enable row level security;

grant select, insert, update, delete on public.gps_devices to authenticated;

drop policy if exists gps_devices_select_members on public.gps_devices;
create policy gps_devices_select_members
  on public.gps_devices for select
  to authenticated
  using (
    tenant_id in (
      select m.tenant_id
      from public.memberships m
      where m.user_id = (select auth.uid())
        and m.is_active = true
    )
  );

drop policy if exists gps_devices_insert_managers on public.gps_devices;
create policy gps_devices_insert_managers
  on public.gps_devices for insert
  to authenticated
  with check (
    tenant_id in (
      select m.tenant_id
      from public.memberships m
      where m.user_id = (select auth.uid())
        and m.is_active = true
        and m.role in ('owner', 'admin', 'manager')
    )
  );

drop policy if exists gps_devices_update_managers on public.gps_devices;
create policy gps_devices_update_managers
  on public.gps_devices for update
  to authenticated
  using (
    tenant_id in (
      select m.tenant_id
      from public.memberships m
      where m.user_id = (select auth.uid())
        and m.is_active = true
        and m.role in ('owner', 'admin', 'manager')
    )
  )
  with check (
    tenant_id in (
      select m.tenant_id
      from public.memberships m
      where m.user_id = (select auth.uid())
        and m.is_active = true
        and m.role in ('owner', 'admin', 'manager')
    )
  );

drop policy if exists gps_devices_delete_managers on public.gps_devices;
create policy gps_devices_delete_managers
  on public.gps_devices for delete
  to authenticated
  using (
    tenant_id in (
      select m.tenant_id
      from public.memberships m
      where m.user_id = (select auth.uid())
        and m.is_active = true
        and m.role in ('owner', 'admin', 'manager')
    )
  );

comment on table public.gps_devices is
  'Maps a tenant vehicle to an external GPS provider device. Provider credentials must remain server-side.';
comment on column public.gps_devices.device_identifier is
  'External provider device unique identifier; not a password or API token.';
