import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import IconeUsuario from '../../../../assets/iconeCadastroUsuario.svg'
import Modal from '../../../../components/Modal'
import ConfirmDialog from '../../../../components/ConfirmDialog'
import FormField from '../../../../components/FormField'
import { UsuariosService, DepartamentosService } from '../../../../services/apiServices'
import type { UsuarioView as Usuario } from '../../../../services/viewMappers'

interface DepartamentoOptionItem {
  id: string | number
  codigo: string
  nome: string
}

interface EdicaoModalProps {
  isOpen: boolean
  onClose: () => void
  usuario: Usuario | null
  departamentoNomeStr: string
  onSave: (id: string, data: Record<string, unknown>) => Promise<void>
  onHistory?: () => void
  perfilOptions: { value: string; label: string }[]
  departamentos?: DepartamentoOptionItem[]
  onOpenLookup?: (entity: string, cb: (id: string, display: string) => void) => void
}

export default function EdicaoModal({
  isOpen,
  onClose,
  usuario,
  departamentoNomeStr,
  onSave,
  onHistory,
  perfilOptions,
  departamentos,
  onOpenLookup,
}: EdicaoModalProps) {
  const [form, setForm] = useState({
    nome: '',
    email: '',
    departamentoId: '',
    departamentoNome: '',
    perfil: '',
    status: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [departamentosList, setDepartamentosList] = useState<DepartamentoOptionItem[]>(departamentos || [])

  useEffect(() => {
    if (departamentos && departamentos.length > 0) {
      setDepartamentosList(departamentos)
    } else if (isOpen) {
      DepartamentosService.list()
        .then((items) => {
          setDepartamentosList(items.map((d) => ({ id: d.id, codigo: d.codigo, nome: d.nome })))
        })
        .catch(() => {})
    }
  }, [departamentos, isOpen])

  useEffect(() => {
    if (isOpen && usuario) {
      setForm({
        nome: usuario.nome,
        email: usuario.email,
        departamentoId: String(usuario.departamentoId || ''),
        departamentoNome: departamentoNomeStr,
        perfil: usuario.perfil,
        status: usuario.status || 'Ativo',
      })
      setError('')
      setFieldErrors({})
    }
  }, [isOpen, usuario, departamentoNomeStr])

  if (!isOpen || !usuario) return null

  const handleSubmit = async (overrideStatus?: string | React.MouseEvent) => {
    const targetStatus = typeof overrideStatus === 'string' ? overrideStatus : form.status

    const errors: Record<string, string> = {}
    if (!form.nome) errors.nome = 'Campo obrigatório'
    if (!form.email) errors.email = 'Campo obrigatório'
    if (!form.departamentoId) errors.departamentoId = 'Campo obrigatório'
    if (!form.perfil) errors.perfil = 'Campo obrigatório'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      setError('')
      setFieldErrors({})

      const depId = Number(form.departamentoId)
      if (!Number.isInteger(depId) || depId <= 0) {
        throw new Error('Selecione um departamento válido.')
      }

      await onSave(usuario.id, {
        nome: form.nome,
        email: form.email,
        departamentoId: String(depId),
        departamento_id: depId,
        perfil: form.perfil,
        status: targetStatus,
      })
      if (targetStatus === 'Inativo' && form.status !== 'Inativo') {
        toast.success('Cadastro inativado com sucesso!')
      } else if (targetStatus === 'Ativo' && form.status !== 'Ativo') {
        toast.success('Cadastro reativado com sucesso!')
      } else {
        toast.success('Cadastro editado com sucesso!')
      }
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar')
    } finally {
      setLoading(false)
    }
  }

  const departamentoOptions = [
    { value: '', label: 'Selecione um departamento...' },
    ...departamentosList.map((d) => ({
      value: String(d.id),
      label: `${d.codigo} - ${d.nome}`,
    })),
  ]

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        icon={IconeUsuario}
        title="Editar Usuário"
        onHistory={onHistory}
        isLoading={loading}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <button
              type="button"
              className={`ui-modal__btn ${form.status === 'Ativo' ? 'ui-modal__btn--danger' : 'ui-modal__btn--primary'}`}
              onClick={() => setConfirmOpen(true)}
            >
              {form.status === 'Ativo' ? 'Inativar' : 'Ativar'}
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="ui-modal__btn ui-modal__btn--secondary"
                onClick={onClose}
                disabled={loading}
              >
                Fechar
              </button>
              <button
                type="button"
                className="ui-modal__btn ui-modal__btn--primary"
                onClick={handleSubmit}
                disabled={loading}
              >
                <span className="ui-modal__btn-plus">{loading ? '' : '+'}</span>
                {loading ? 'Aguarde...' : 'Salvar'}
              </button>
            </div>
          </div>
        }
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <FormField label="Matrícula" value={usuario.matricula} disabled />
          <FormField label="Status" value={form.status} disabled />
          <FormField
            label="Nome"
            required
            error={fieldErrors.nome}
            value={form.nome}
            onChange={(v) => setForm({ ...form, nome: v })}
          />
          <FormField
            label="E-mail"
            required
            error={fieldErrors.email}
            value={form.email}
            onChange={(v) => setForm({ ...form, email: v })}
          />
          <FormField
            label="Departamento"
            required
            error={fieldErrors.departamentoId}
            type="lookup"
            value={form.departamentoNome}
            onChange={(v) => setForm((prev) => ({ ...prev, departamentoNome: v, departamentoId: '' }))}
            placeholder="Buscar departamento..."
            lookupEntity="departamentos"
            onLookup={() => {
              onOpenLookup?.('departamentos', (id, display) => {
                setForm((prev) => ({ ...prev, departamentoId: id, departamentoNome: display }))
              })
            }}
            onLookupMatch={(id, display) => {
              setForm((prev) => ({ ...prev, departamentoId: id, departamentoNome: display || prev.departamentoNome }))
            }}
          />
          <FormField
            label="Perfil" required error={fieldErrors.perfil}
            type="select" value={form.perfil}
            onChange={(v) => setForm({ ...form, perfil: v })} options={perfilOptions}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <FormField
              label="Senha Padrão"
              value="aquisio123"
              onChange={() => {}}
              disabled
              type="text"
              autoComplete="off"
            />
            <button type="button" className="ui-modal__btn ui-modal__btn--secondary" onClick={() => setResetConfirmOpen(true)} style={{ width: 'fit-content' }}>
              Redefinir para Padrão
            </button>
          </div>
        </div>
        {error && <div style={{ color: '#ef4444', marginTop: '16px', fontSize: '14px' }}>{error}</div>}
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        title={`${form.status === 'Ativo' ? 'Inativar' : 'Ativar'} Cadastro`}
        message={`Tem certeza que deseja ${form.status === 'Ativo' ? 'inativar' : 'ativar'} este item? ${form.status === 'Ativo' ? 'Ele não aparecerá em novas buscas.' : ''}`}
        confirmLabel={form.status === 'Ativo' ? 'Inativar' : 'Ativar'}
        isDestructive={form.status === 'Ativo'}
        isLoading={loading}
        onConfirm={() => handleSubmit(form.status === 'Ativo' ? 'Inativo' : 'Ativo')}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        title="Redefinir Senha"
        message="Tem certeza que deseja redefinir a senha deste usuário para a Senha Padrão (aquisio123)? Ele precisará alterá-la no próximo login."
        confirmLabel="Confirmar"
        isDestructive={true}
        isLoading={loading}
        onConfirm={async () => {
          if (!usuario) return
          try {
            setLoading(true)
            await UsuariosService.update(usuario.id, { senha: 'aquisio123' })
            toast.success('Senha redefinida para o padrão com sucesso!')
            setResetConfirmOpen(false)
          } catch {
            toast.error('Erro ao redefinir senha.')
          } finally {
            setLoading(false)
          }
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </>
  )
}
