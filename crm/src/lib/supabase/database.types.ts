// Formato das tabelas do Supabase (ver supabase/migrations). Só o servidor usa.

import type { AiPermissions, AiStatus } from "@/lib/ai";
import type { DevPanels } from "@/lib/developer";
import type { FeedbackTopic } from "@/lib/feedback";
import type { PixKeyKind } from "@/lib/pix";
import type { AnyPlanId } from "@/lib/plans";

/** As tabelas de nota fiscal continuam no banco, com a emissão escondida até haver outro emissor. */
type NfseStatus =
  "emitindo" | "agendada" | "enviada" | "emitida" | "erro" | "cancelando" | "cancelada" | "cancelamento_negado";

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
  trial_ends_at: string | null;
  samples_seeded_at: string | null;
  samples_removed_at: string | null;
  hidden_modules: string[];
  products: string[];
  ready_messages: { id: string; title: string; body: string }[] | null;
  stages: string[] | null;
  origins: string[] | null;
};

type MemberRow = {
  company_id: string;
  user_id: string;
  role: string;
  name: string;
  email: string;
  created_at: string;
};

type InviteRow = Owned & {
  token_hash: string;
  name: string;
  expires_at: string;
  used_at: string | null;
};

type ClientRow = Owned & {
  name: string;
  phone: string;
  stage: string;
  origin: string;
  detail: string;
  last_contact: string;
  responsible_id: string | null;
  sample: boolean;
  lost_on: string | null;
  lost_reason: string;
};

type ClientNoteRow = Owned & {
  client_id: string;
  kind: "whatsapp" | "ligacao" | "pessoalmente" | "email" | "anotacao";
  body: string;
  happened_on: string;
};

type ChargeRow = Owned & {
  person: string;
  description: string;
  value: number;
  due_date: string;
  paid_at: string | null;
  stripe_invoice_id: string | null;
  payment_url: string;
  gateway_status: "aberta" | "paga" | "estornada" | null;
  gateway_claimed_at: string | null;
  paid_via: "manual" | "stripe" | null;
  sample: boolean;
};

type PaymentAccountRow = {
  company_id: string;
  environment: "producao" | "testes";
  account_name: string;
  api_key_cipher: string;
  webhook_id: string;
  webhook_secret_cipher: string;
  connected_at: string;
};

/** A chave PIX da empresa, que vai no QR das cobranças. */
type PixKeyRow = {
  company_id: string;
  kind: PixKeyKind;
  key: string;
  holder: string;
  city: string;
  updated_at: string;
};

type GatewayCustomerRow = {
  company_id: string;
  client_id: string;
  stripe_customer_id: string;
  created_at: string;
};

type CatalogRow = Owned & {
  kind: string;
  name: string;
  category: string;
  detail: string;
  price: number;
  active: boolean;
  sample: boolean;
};

type TicketRow = Owned & {
  kind: string;
  number: number;
  person: string;
  description: string;
  value: number;
  stage: number;
  sample: boolean;
};

type EventRow = Owned & {
  kind: string;
  subject: string;
  person: string;
  starts_at: string;
  sample: boolean;
};

type RecordRow = Owned & {
  kind: string;
  name: string;
  detail: string;
  status: string;
  value: number | null;
  due_date: string | null;
  deal: "venda" | "aluguel" | null;
  sample: boolean;
  video_url: string | null;
  case_number: string | null;
  court: string | null;
  process_id: string | null;
};

type RecordNoteRow = Owned & {
  record_id: string;
  body: string;
  happened_on: string;
};

type PhotoRow = Owned & {
  record_id: string;
  path: string;
  position: number;
};

type TaskRow = Owned & {
  title: string;
  due_date: string | null;
  done_at: string | null;
  client_id: string | null;
  sample: boolean;
};

type SubscriptionRow = {
  company_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  /** Desde o primeiro PIX conferido. Nulo é pedido à espera do pagamento, ou assinatura encerrada. */
  active_since: string | null;
  ended_at: string | null;
  value: number;
  contact_phone: string;
  created_at: string;
  plan: AnyPlanId | null;
  seats: number | null;
  storage_gb: number | null;
  photos_per_record: number | null;
};

type ClientProjectRow = {
  company_id: string;
  status: "fila" | "aguardando_org" | "criando" | "configurando" | "pronto" | "erro";
  org_name: string | null;
  project_ref: string | null;
  db_password: string | null;
  publishable_key: string | null;
  secret_key: string | null;
  signing_key: string | null;
  signing_key_id: string | null;
  copied_at: string | null;
  detail: string | null;
  created_at: string;
  updated_at: string;
};

type InvoiceRow = {
  id: string;
  company_id: string;
  value: number;
  due_date: string;
  status: "pendente" | "paga" | "cancelada";
  paid_at: string | null;
  invoice_url: string;
  updated_at: string;
};

type FeedbackRow = Owned & {
  user_id: string;
  topics: FeedbackTopic[];
  message: string;
  whatsapp: string;
  done_at: string | null;
};

type CaptureLinkRow = {
  company_id: string;
  token: string;
  active: boolean;
  created_at: string;
};

type CaptureHitRow = {
  id: number;
  company_id: string;
  ip_hash: string;
  created_at: string;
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

type NfseSettingsRow = {
  company_id: string;
  service_id: string;
  service_code: string;
  service_name: string;
  iss_rate: number;
  retain_iss: boolean;
  nbs_code: string;
  tax_situation_code: string;
  tax_classification_code: string;
  operation_indicator_code: string;
  observations: string;
  updated_at: string;
};

type NfseNoteRow = {
  id: string;
  company_id: string;
  charge_id: string | null;
  asaas_invoice_id: string | null;
  status: NfseStatus;
  person: string;
  description: string;
  value: number;
  issue_date: string;
  number: string;
  validation_code: string;
  pdf_url: string;
  xml_url: string;
  message: string;
  test: boolean;
  created_at: string;
  updated_at: string;
};

type GoogleConnectionRow = {
  user_id: string;
  service: "agenda" | "gmail";
  company_id: string;
  google_sub: string;
  google_email: string;
  refresh_token_cipher: string;
  connected_at: string;
  broken_at: string | null;
};

type SentEmailRow = {
  id: string;
  company_id: string;
  user_id: string | null;
  from_email: string;
  to_email: string;
  subject: string;
  body: string;
  created_at: string;
};

export type ErrorRow = {
  id: string;
  fingerprint: string;
  level: "erro" | "aviso";
  source: "navegador" | "servidor";
  name: string;
  message: string;
  frames: string;
  route: string;
  release: string;
  device: string;
  trail: string[];
  publishable: boolean;
  occurrences: number;
  first_seen: string;
  last_seen: string;
  resolved_at: string | null;
  issue_number: number | null;
  issue_claimed_at: string | null;
  issue_synced_at: string | null;
};

type AiSettingsRow = {
  company_id: string;
  enabled: boolean;
  permissions: AiPermissions;
  updated_at: string;
};

type AiConnectionRow = {
  id: string;
  company_id: string;
  user_id: string;
  client_id: string;
  client_name: string;
  redirect_host: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

type AiLogRow = {
  id: number;
  company_id: string;
  user_id: string;
  connection_id: string | null;
  module: string;
  op: "criar" | "alterar" | "excluir";
  item: string;
  created_at: string;
};

/** O que o servidor do SIGRA aguenta. Uma linha só (id 1), trocada no painel do desenvolvedor. */
type ServerLimitsRow = {
  id: number;
  name: string;
  database_mb: number;
  storage_gb: number;
  egress_gb: number;
  updated_at: string;
};

/** A planilha que o administrador envia na tela Lucro. Uma linha só (id 1). */
type ProfitSheetRow = {
  id: number;
  file_name: string;
  sheets: unknown;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      companies: Table<CompanyRow, "name", false>;
      company_members: Table<MemberRow, "company_id" | "user_id">;
      invites: Table<InviteRow, "company_id" | "token_hash" | "name">;
      clients: Table<ClientRow, "company_id" | "name" | "stage">;
      client_notes: Table<ClientNoteRow, "company_id" | "client_id" | "kind">;
      charges: Table<ChargeRow, "company_id" | "person" | "value" | "due_date">;
      catalog_items: Table<CatalogRow, "company_id" | "kind" | "name" | "price">;
      tickets: Table<TicketRow, "company_id" | "kind" | "person">;
      events: Table<EventRow, "company_id" | "kind" | "subject" | "person" | "starts_at">;
      records: Table<RecordRow, "company_id" | "kind" | "name" | "status">;
      tasks: Table<TaskRow, "company_id" | "title">;
      record_photos: Table<PhotoRow, "company_id" | "record_id" | "path">;
      record_notes: Table<RecordNoteRow, "company_id" | "record_id" | "body">;
      subscriptions: Table<SubscriptionRow, "company_id" | "value">;
      invoices: Table<InvoiceRow, "company_id" | "value" | "due_date" | "status">;
      agreed_prices: Table<AgreedPriceRow, "company_id" | "value">;
      admin_attempts: Table<AdminAttemptRow, "ip", false>;
      payment_accounts: Table<
        PaymentAccountRow,
        "company_id" | "environment" | "api_key_cipher" | "webhook_secret_cipher"
      >;
      gateway_customers: Table<GatewayCustomerRow, "company_id" | "client_id" | "stripe_customer_id">;
      pix_keys: Table<PixKeyRow, "company_id" | "kind" | "key" | "holder" | "city">;
      nfse_settings: Table<NfseSettingsRow, "company_id" | "service_name">;
      nfse_notes: Table<NfseNoteRow, "company_id" | "person" | "description" | "value" | "issue_date">;
      google_connections: Table<
        GoogleConnectionRow,
        "user_id" | "service" | "company_id" | "google_sub" | "google_email" | "refresh_token_cipher"
      >;
      sent_emails: Table<SentEmailRow, "company_id" | "from_email" | "to_email" | "subject" | "body">;
      feedback: Table<FeedbackRow, "company_id">;
      capture_links: Table<CaptureLinkRow, "company_id">;
      capture_hits: Table<CaptureHitRow, "company_id" | "ip_hash">;
      ai_settings: Table<AiSettingsRow, "company_id">;
      ai_connections: Table<AiConnectionRow, "company_id" | "user_id" | "client_id">;
      ai_log: Table<AiLogRow, "company_id" | "user_id" | "module" | "op">;
      app_errors: Table<ErrorRow, "fingerprint" | "level" | "source", false>;
      profit_sheets: Table<ProfitSheetRow, "file_name" | "sheets", false>;
      client_projects: Table<ClientProjectRow, "company_id">;
      server_limits: Table<ServerLimitsRow, "name" | "database_mb" | "storage_gb" | "egress_gb", false>;
    };
    Views: { [name: string]: never };
    Functions: {
      delete_account: { Args: { target: string }; Returns: undefined };
      // Aparelhos conectados: gravar é só do servidor; listar e encerrar, só as sessões da própria pessoa.
      record_session_device: {
        Args: { target_session: string; target_user: string; agent: string; address: string | null };
        Returns: undefined;
      };
      list_my_sessions: {
        Args: Record<string, never>;
        Returns: {
          id: string;
          current: boolean;
          created_at: string;
          last_seen: string;
          user_agent: string | null;
          ip: string | null;
        }[];
      };
      end_my_session: { Args: { target: string }; Returns: boolean };
      // Configurações da conta do desenvolvedor: só o servidor libera um login, depois de conferir o código.
      unlock_developer_settings: { Args: { target_session: string }; Returns: undefined };
      // Mensalidade por PIX: só o servidor. Sem `invoice`, é o primeiro pagamento.
      confirm_pix_payment: { Args: { target: string; invoice?: string | null }; Returns: undefined };
      end_pix_subscription: { Args: { target: string }; Returns: undefined };
      // Painel do desenvolvedor: só o servidor, com a chave secreta. Cada uma devolve um JSON (lib/developer.ts).
      dev_overview: { Args: Record<string, never>; Returns: DevPanels["dev_overview"] };
      dev_accounts: { Args: Record<string, never>; Returns: DevPanels["dev_accounts"] };
      dev_companies: { Args: Record<string, never>; Returns: DevPanels["dev_companies"] };
      dev_revenue: { Args: Record<string, never>; Returns: DevPanels["dev_revenue"] };
      dev_usage: { Args: Record<string, never>; Returns: DevPanels["dev_usage"] };
      dev_integrations: { Args: Record<string, never>; Returns: DevPanels["dev_integrations"] };
      dev_database: { Args: Record<string, never>; Returns: DevPanels["dev_database"] };
      dev_security: { Args: Record<string, never>; Returns: DevPanels["dev_security"] };
      dev_limits: { Args: Record<string, never>; Returns: DevPanels["dev_limits"] };
      storage_usage: { Args: Record<string, never>; Returns: { used: number; total: number | null }[] };
      media_limits: { Args: Record<string, never>; Returns: { photos: number | null; video: boolean }[] };
      plan_usage: {
        Args: Record<string, never>;
        Returns: {
          people: number;
          seats: number | null;
          storage_used: number;
          storage_total: number | null;
          most_photos: number;
          photo_limit: number | null;
          videos: number;
          video_allowed: boolean;
        }[];
      };
      companies_storage: {
        Args: Record<string, never>;
        Returns: { company_id: string; used: number; total: number | null }[];
      };
      save_pipeline: {
        Args: {
          new_stages: string[] | null;
          new_origins: string[] | null;
          stage_renames: Record<string, string>;
          origin_renames: Record<string, string>;
        };
        Returns: undefined;
      };
      /** Só responde a um app de IA conectado (token com client_id); para os outros, null. */
      ai_status: { Args: Record<string, never>; Returns: AiStatus | null };
      /** Só o servidor, com a chave secreta. Guarda um erro ou soma mais uma vez no que já existe. */
      record_app_error: {
        Args: {
          p_error: Pick<
            ErrorRow,
            | "fingerprint"
            | "level"
            | "source"
            | "name"
            | "message"
            | "frames"
            | "route"
            | "release"
            | "device"
            | "trail"
            | "publishable"
          > & { issues: boolean };
          p_ip_hash: string | null;
        };
        Returns: { saved: false } | { saved: true; sync: boolean; reopened: boolean; item: ErrorRow };
      };
    };
    Enums: { [name: string]: never };
    CompositeTypes: { [name: string]: never };
  };
};
