import { useState } from 'react'
import IconeSenha from '../../assets/iconeSenha.svg'
import { authService, type UsuarioAutenticado } from '../../services/authService'
import Modal from '../Modal'
import './style.css'

export type UserMenuModalProps = {
  isOpen: boolean
  onClose: () => void
  user: UsuarioAutenticado | null
  estabelecimento?: { codigo?: string | number; nome?: string; matriz?: boolean } | null
}

export default function UserMenuModal({ isOpen, onClose, user, estabelecimento }: UserMenuModalProps) {
  const [changePwdOpen, setChangePwdOpen] = useState(false)
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [novaSenhaConfirmacao, setNovaSenhaConfirmacao] = useState('')
  const [pwdLoading, setPwdLoading] = useState(false)
  const [pwdError, setPwdError] = useState<string | null>(null)
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null)

  if (!isOpen && !changePwdOpen) return null

  const handleOpenChangePwd = () => {
    onClose()
    setSenhaAtual('')
    setNovaSenha('')
    setNovaSenhaConfirmacao('')
    setPwdError(null)
    setPwdSuccess(null)
    setChangePwdOpen(true)
  }

  const handleSavePassword = async () => {
    if (!senhaAtual) {
      setPwdError('Informe a senha atual.')
      return
    }
    if (!novaSenha || novaSenha.length < 8) {
      setPwdError('A nova senha deve possuir no mínimo 8 caracteres.')
      return
    }
    if (novaSenha !== novaSenhaConfirmacao) {
      setPwdError('A confirmação da nova senha não confere.')
      return
    }

    try {
      setPwdLoading(true)
      setPwdError(null)
      const res = await authService.alterarSenha(senhaAtual, novaSenha, novaSenhaConfirmacao)
      setPwdSuccess(res.message || 'Senha alterada com sucesso!')
      setTimeout(() => {
        setChangePwdOpen(false)
      }, 1500)
    } catch (err: any) {
      setPwdError(err?.message || 'Falha ao alterar senha. Verifique os dados e tente novamente.')
    } finally {
      setPwdLoading(false)
    }
  }

  const perfilLabel = user?.perfil
    ? user.perfil.charAt(0).toUpperCase() + user.perfil.slice(1)
    : 'Administrador'

  return (
    <>
      {isOpen && (
        <>
          <div className="user-menu-backdrop" onClick={onClose} aria-hidden="true" />
          <div className="user-menu-panel" role="dialog" aria-modal="true" aria-label="Menu do Usuário">
            <div className="user-menu-header">
              <div className="user-menu-header__top">
                <h3 className="user-menu-header__name">{user?.nome || 'Usuário'}</h3>
                <span className="user-menu-header__badge">{perfilLabel}</span>
              </div>
              <span className="user-menu-header__email">{user?.email}</span>
            </div>

            <div className="user-menu-body">
              <div className="user-menu-row">
                <span className="user-menu-row__label">Matrícula</span>
                <span className="user-menu-row__value tabular">{user?.matricula || '—'}</span>
              </div>
              <div className="user-menu-row">
                <span className="user-menu-row__label">Departamento</span>
                <span className="user-menu-row__value">{user?.departamento?.nome || '—'}</span>
              </div>
              <div className="user-menu-row">
                <span className="user-menu-row__label">Estabelecimento</span>
                <span className="user-menu-row__value">
                  {estabelecimento
                    ? `${estabelecimento.codigo ?? ''} · ${estabelecimento.nome ?? ''}${estabelecimento.matriz !== undefined ? (estabelecimento.matriz ? ' (Matriz)' : ' (Filial)') : ''}`
                    : 'Matriz'}
                </span>
              </div>
            </div>

            <div className="user-menu-actions">
              <button
                type="button"
                className="user-menu-btn user-menu-btn--secondary"
                onClick={handleOpenChangePwd}
              >
                <img src={IconeSenha} alt="" aria-hidden className="user-menu-btn__icon" />
                Alterar senha
              </button>
            </div>
          </div>
        </>
      )}

      {changePwdOpen && (
        <Modal
          isOpen={changePwdOpen}
          onClose={() => setChangePwdOpen(false)}
          title="Alteração de Senha"
          width="420px"
          primaryLabel="Salvar Senha"
          onPrimary={handleSavePassword}
          secondaryLabel="Cancelar"
          onSecondary={() => setChangePwdOpen(false)}
          isLoading={pwdLoading}
        >
          <div className="change-pwd-form" style={{ padding: '8px 4px' }}>
            {pwdError && <div className="change-pwd-alert change-pwd-alert--error">{pwdError}</div>}
            {pwdSuccess && <div className="change-pwd-alert change-pwd-alert--success">{pwdSuccess}</div>}

            <div className="change-pwd-field">
              <label htmlFor="user-pwd-atual">Senha Atual</label>
              <input
                id="user-pwd-atual"
                type="password"
                placeholder="Informe sua senha atual"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <div className="change-pwd-field">
              <label htmlFor="user-pwd-nova">Nova Senha</label>
              <input
                id="user-pwd-nova"
                type="password"
                placeholder="Mínimo de 8 caracteres"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <div className="change-pwd-field">
              <label htmlFor="user-pwd-conf">Confirmar Nova Senha</label>
              <input
                id="user-pwd-conf"
                type="password"
                placeholder="Repita a nova senha"
                value={novaSenhaConfirmacao}
                onChange={(e) => setNovaSenhaConfirmacao(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
