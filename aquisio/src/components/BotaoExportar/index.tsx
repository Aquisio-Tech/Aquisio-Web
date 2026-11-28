import IconeDownload from '../../assets/iconeDownload.svg'

interface BotaoExportarProps {
  onClick: () => void
  rotulo?: string
  disabled?: boolean
  title?: string
}

/** Botão secundário padrão para exportação de listas em planilha .xlsx fora da ActionBar. */
export default function BotaoExportar({
  onClick,
  rotulo = 'Exportar',
  disabled = false,
  title = 'Exportar para Excel (.xlsx)',
}: BotaoExportarProps) {
  return (
    <button type="button" className="btn-secondary btn-exportar" onClick={onClick} disabled={disabled} title={title}>
      <img src={IconeDownload} alt="" aria-hidden className="btn-exportar__icon" />
      {rotulo}
    </button>
  )
}
