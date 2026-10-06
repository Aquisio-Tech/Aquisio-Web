import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import TopHeader from '../../../components/TopHeader'
import FormField from '../../../components/FormField'
import { tenantService, type OnboardingInput } from '../../../services/tenantService'
import { useTenant } from '../../../context/TenantContext'
import './style.css'
import { maskCnpj, onlyDigits } from '../../../utils/masks'
import { useCnpjLookup } from '../../../hooks/useCnpjLookup'

type FieldErrors = Partial<Record<keyof OnboardingInput, string>>

function EmpresaOnboarding() {
  const navigate = useNavigate()
  const { applyOnboardingContext } = useTenant()
  const [form, setForm] = useState<OnboardingInput>({ razao_social: '', nome_fantasia: '', cnpj: '', codigo_estabelecimento: '', nome_estabelecimento: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [requestError, setRequestError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const cnpjLookup = useCnpjLookup((data) => setForm((current) => ({ ...current, razao_social: current.razao_social || data.razao_social || '', nome_fantasia: current.nome_fantasia || data.nome_fantasia || '', nome_estabelecimento: current.nome_estabelecimento || data.nome_fantasia || '' })))

  const update = (field: keyof OnboardingInput) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setRequestError(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: FieldErrors = {}
    if (!form.razao_social.trim()) nextErrors.razao_social = 'Informe a razão social.'
    if (!form.cnpj.trim()) nextErrors.cnpj = 'Informe o CNPJ.'
    if (!form.nome_estabelecimento.trim()) nextErrors.nome_estabelecimento = 'Informe o nome do estabelecimento.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      setSaving(true)
      setRequestError(null)
      const result = await tenantService.completeOnboarding({ ...form, cnpj: onlyDigits(form.cnpj), nome_fantasia: form.nome_fantasia?.trim() || undefined, codigo_estabelecimento: form.codigo_estabelecimento?.trim() || undefined })
      applyOnboardingContext(result.empresa, result.estabelecimento)
      navigate('/inicio', { replace: true })
    } catch (cause) {
      setRequestError(cause instanceof Error ? cause.message : 'Não foi possível concluir o cadastro. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="onboarding-page">
      <TopHeader variant="auth" />
      <main className="onboarding-main">
        <section className="onboarding-card" aria-labelledby="onboarding-title">
          <div className="onboarding-intro"><span className="onboarding-kicker">Primeiro acesso</span><h1 id="onboarding-title">Configure seu ambiente</h1><p>Cadastre a empresa e o estabelecimento matriz para começar a operar no AQUISIO.</p></div>
          <div className="onboarding-step" aria-label="Etapa 1 de 1"><span className="onboarding-step__number">1</span><span><strong>Empresa e matriz</strong><small>Dados do contexto principal</small></span></div>
          {requestError && <div className="onboarding-alert" role="alert">{requestError}</div>}
          <form className="onboarding-form" noValidate onSubmit={submit}>
            <fieldset disabled={saving}>
              <legend>Dados da empresa</legend>
              <div className="onboarding-grid">
                <FormField label="Razão social" required value={form.razao_social} error={errors.razao_social} onChange={update('razao_social')} autoComplete="organization" />
                <FormField label="Nome fantasia" value={form.nome_fantasia} onChange={update('nome_fantasia')} autoComplete="organization" />
              <div><FormField label="CNPJ" required value={form.cnpj} error={errors.cnpj} onChange={(value) => update('cnpj')(maskCnpj(value))} onBlur={() => void cnpjLookup.lookup(form.cnpj)} inputMode="numeric" placeholder="00.000.000/0000-00" /><p role="status" aria-live="polite">{cnpjLookup.loading ? 'Consultando CNPJ…' : cnpjLookup.error || ''}</p></div>
              </div>
              <legend className="onboarding-form__legend">Estabelecimento matriz</legend>
              <div className="onboarding-grid">
                <FormField label="Código do estabelecimento" value={form.codigo_estabelecimento} onChange={update('codigo_estabelecimento')} />
                <FormField label="Nome do estabelecimento" required value={form.nome_estabelecimento} error={errors.nome_estabelecimento} onChange={update('nome_estabelecimento')} />
              </div>
            </fieldset>
            <div className="onboarding-actions"><span>Você poderá complementar outros cadastros depois.</span><button className="btn-primary" type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Concluir e acessar o sistema'}</button></div>
          </form>
        </section>
      </main>
    </div>
  )
}

export default EmpresaOnboarding
