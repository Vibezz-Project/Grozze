/**
 * Contratos (payloads e respostas) da API do Grozze.
 */
import type {
  AuditEntry,
  ConsentState,
  ContentState,
  Lead,
  MovieOverride,
  Preferences,
  Profile,
} from '@/shared/lib/types';

export type {
  AuditEntry,
  ConsentState,
  ContentState,
  Lead,
  MovieOverride,
  Preferences,
  Profile,
};

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Corpo de erro padrão retornado pela API. */
export interface ApiErrorBody {
  error: { code: string; message: string };
}

/* Autenticação, conta e favoritos: ver `./grozze/grozzeTypes` (API real). */

/* ---------- Leads e contato ---------- */

/** Formulário de origem. */
export type LeadSource = 'contact' | 'newsletter';

/** `POST /api/leads`. */
export interface CreateLeadRequest {
  source: LeadSource;
  name: string;
  email: string;
  /** Só no contato. */
  message?: string;
  marketingConsent: boolean;
}

/** Item de `GET /api/admin/leads`. */
export interface GrozzeLead {
  id: string;
  source: LeadSource;
  name: string;
  email: string;
  /** `null` na newsletter. */
  message: string | null;
  marketingConsent: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Payload da API SendMail já existente (ver api-sendmail.md). */
export interface SendMailRequest {
  to: string;
  from_email: string;
  from_name: string;
  assunto: string;
  nome: string;
  email: string;
  telefone: string;
  mensagem: string;
}

/* ---------- Consentimento ---------- */

export type CreateConsentRequest = ConsentState;
