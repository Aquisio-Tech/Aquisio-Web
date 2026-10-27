import React from 'react'
import { ApiError } from '../services/api'

export interface ParsedFormErrors {
  fieldErrors: Record<string, string>
  generalError?: string
}

export function extractFormErrors(err: unknown): ParsedFormErrors {
  const fieldErrors: Record<string, string> = {}
  let generalError: string | undefined = undefined

  // 1. Structured errors dictionary from ApiError
  if (err instanceof ApiError && err.errors) {
    for (const [key, value] of Object.entries(err.errors)) {
      const msg = Array.isArray(value) ? value[0] : String(value)
      if (!msg) continue

      fieldErrors[key] = msg

      // Map snake_case to camelCase
      const camel = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
      fieldErrors[camel] = msg

      // Key aliases
      if (key === 'cnpj' || key === 'cpf' || key === 'documento') {
        fieldErrors.documento = msg
        fieldErrors.cnpj = msg
        fieldErrors.cpf = msg
      }
      if (key === 'departamento_id' || key === 'departamento') {
        fieldErrors.departamentoId = msg
        fieldErrors.departamentoNome = msg
      }
      if (key === 'categoria_id' || key === 'categorias' || key === 'categoria') {
        fieldErrors.categoriaId = msg
        fieldErrors.categoriaNome = msg
        fieldErrors.categorias = msg
      }
      if (key === 'unidade_id' || key === 'unidade') {
        fieldErrors.unidadeId = msg
        fieldErrors.unidadeNome = msg
      }
      if (key === 'fornecedor_matriz_id') {
        fieldErrors.matrizVinculadaNome = msg
        fieldErrors.matrizVinculadaId = msg
      }
    }
  }

  // 2. Keyword fallback on error message
  const rawMessage = (err && typeof err === 'object' && 'message' in err && typeof (err as any).message === 'string')
    ? (err as any).message
    : (typeof err === 'string' ? err : '')

  if (rawMessage) {
    const lower = rawMessage.toLowerCase()

    if ((lower.includes('e-mail') || lower.includes('email')) && !fieldErrors.email) {
      fieldErrors.email = rawMessage
    }
    if ((lower.includes('cnpj') || lower.includes('cpf') || lower.includes('documento')) && !fieldErrors.documento) {
      fieldErrors.documento = rawMessage
      fieldErrors.cnpj = rawMessage
      fieldErrors.cpf = rawMessage
    }
    if ((lower.includes('matrícula') || lower.includes('matricula')) && !fieldErrors.matricula) {
      fieldErrors.matricula = rawMessage
    }
    if ((lower.includes('código') || lower.includes('codigo')) && !fieldErrors.codigo) {
      fieldErrors.codigo = rawMessage
    }
    if ((lower.includes('razão social') || lower.includes('razao social')) && !fieldErrors.razaoSocial) {
      fieldErrors.razaoSocial = rawMessage
    }
    if ((lower.includes('descrição') || lower.includes('descricao')) && !fieldErrors.descricao) {
      fieldErrors.descricao = rawMessage
    }
    if (lower.includes('perfil') && !fieldErrors.perfil) {
      fieldErrors.perfil = rawMessage
    }
    if (lower.includes('departamento') && !fieldErrors.departamentoId) {
      fieldErrors.departamentoId = rawMessage
      fieldErrors.departamentoNome = rawMessage
    }
    if ((lower.includes('telefone') || lower.includes('contato')) && !fieldErrors.telefone) {
      fieldErrors.telefone = rawMessage
    }
  }

  // 3. If no specific field was mapped, expose general error
  if (Object.keys(fieldErrors).length === 0) {
    generalError = rawMessage || 'Ocorreu um erro ao processar a solicitação.'
  }

  return { fieldErrors, generalError }
}

export function FormAlert({ message }: { message?: string }) {
  if (!message) return null

  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '10px 14px',
        borderRadius: '6px',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        color: '#b91c1c',
        fontSize: '13px',
        lineHeight: 1.4,
        marginTop: '12px',
      }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#ef4444"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0 }}
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{message}</span>
    </div>
  )
}
