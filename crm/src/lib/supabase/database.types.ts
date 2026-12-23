// Formato das tabelas do Supabase (ver supabase/migrations). Só o servidor usa.

type Table<Row, Required extends keyof Row, Parent extends boolean = true> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Row>;
  Update: Partial<Row>;
  Relationships: Parent extends true
    ? [
        {
          foreignKeyName: string;
          columns: ["company_id"];
          isOneToOne: false;
          referencedRelation: "companies";
          referencedColumns: ["id"];
        },
      ]
    : [];
};

type Owned = {
  id: string;
  company_id: string;
  created_at: string;
};

type CompanyRow = {
  id: string;
  name: string;
  segment: string;
  team_size: string | null;
  created_at: string;
};

type MemberRow = {
  company_id: string;
  user_id: string;
  role: string;
  created_at: string;
};

type ClientRow = Owned & {
  name: string;
  phone: string;
  stage: string;
  origin: string;
  detail: string;
  last_contact: string;
};

type ChargeRow = Owned & {
  person: string;
  description: string;
  value: number;
  due_date: string;
  paid_at: string | null;
  asaas_payment_id: string | null;
  payment_url: string;
  gateway_status: "aberta" | "paga" | "estornada" | null;
  gateway_claimed_at: string | null;
  paid_via: "manual" | "asaas" | null;
};

type PaymentAccountRow = {
  company_id: string;
  environment: "producao" | "testes";
  account_name: string;
  notify: "nenhum" | "email" | "whatsapp";
  api_key_cipher: string;
  webhook_id: string;
  webhook_token_hash: string;
  connected_at: string;
};

type GatewayCustomerRow = {
  company_id: string;
  client_id: string;
  asaas_customer_id: string;
  notify: "nenhum" | "email" | "whatsapp" | "externo";
  created_at: string;
};

type CatalogRow = Owned & {
  kind: string;
  name: string;
  category: string;
  detail: string;
  price: number;
  active: boolean;
};

type TicketRow = Owned & {
  kind: string;
  number: number;
  person: string;
  description: string;
  value: number;
  stage: number;
};

type EventRow = Owned & {
  kind: string;
  subject: string;
  person: string;
  starts_at: string;
};

type RecordRow = Owned & {
  kind: string;
  name: string;
  detail: string;
  status: string;
  value: number | null;
  due_date: string | null;
};

type SubscriptionRow = {
  company_id: string;
  asaas_customer_id: string | null;
  asaas_subscription_id: string | null;
  value: number;
  contact_phone: string;
  created_at: string;
};

type InvoiceRow = {
  asaas_payment_id: string;
  company_id: string;
  value: number;
  due_date: string;
  status: "pendente" | "paga" | "cancelada";
  paid_at: string | null;
  invoice_url: string;
  boleto_url: string;
  updated_at: string;
};

type AgreedPriceRow = {
  company_id: string;
  value: number;
  updated_at: string;
};

type AdminAttemptRow = {
  id: number;
  ip: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      companies: Table<CompanyRow, "name", false>;
      company_members: Table<MemberRow, "company_id" | "user_id">;
      clients: Table<ClientRow, "company_id" | "name" | "stage">;
      charges: Table<ChargeRow, "company_id" | "person" | "value" | "due_date">;
      catalog_items: Table<CatalogRow, "company_id" | "kind" | "name" | "price">;
      tickets: Table<TicketRow, "company_id" | "kind" | "person">;
      events: Table<EventRow, "company_id" | "kind" | "subject" | "person" | "starts_at">;
      records: Table<RecordRow, "company_id" | "kind" | "name" | "status">;
      subscriptions: Table<SubscriptionRow, "company_id" | "value">;
      invoices: Table<InvoiceRow, "asaas_payment_id" | "company_id" | "value" | "due_date" | "status">;
      agreed_prices: Table<AgreedPriceRow, "company_id" | "value">;
      admin_attempts: Table<AdminAttemptRow, "ip", false>;
      payment_accounts: Table<
        PaymentAccountRow,
        "company_id" | "environment" | "api_key_cipher" | "webhook_token_hash"
      >;
      gateway_customers: Table<GatewayCustomerRow, "company_id" | "client_id" | "asaas_customer_id" | "notify">;
    };
    Views: { [name: string]: never };
    Functions: { [name: string]: never };
    Enums: { [name: string]: never };
    CompositeTypes: { [name: string]: never };
  };
};
