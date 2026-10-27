import type { ReactNode } from 'react'

/*
 * Ilustração do hero: as quatro folhas de uma compra (solicitação, cotação,
 * ordem e nota) em cascata. É desenho de papel, não captura de tela do sistema.
 */

const LARGURA = 232
const ALTURA = 160
const PASSO_X = 92
const PASSO_Y = 84

function Folha({ x, y, codigo, titulo, children }: { x: number; y: number; codigo: string; titulo: string; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* sombra chapada, deslocada */}
      <rect x="6" y="8" width={LARGURA} height={ALTURA} rx="6" className="ill-sombra" />
      <path
        d={`M0 6 a6 6 0 0 1 6 -6 H${LARGURA - 26} L${LARGURA} 26 V${ALTURA - 6} a6 6 0 0 1 -6 6 H6 a6 6 0 0 1 -6 -6 Z`}
        className="ill-folha"
      />
      <path d={`M${LARGURA - 26} 0 V20 a6 6 0 0 0 6 6 H${LARGURA}`} className="ill-dobra" />
      <text x="16" y="27" className="ill-codigo">
        {codigo}
      </text>
      <text x="16" y="48" className="ill-titulo">
        {titulo}
      </text>
      {children}
    </g>
  )
}

/** Linhas cinza que fazem as vezes de texto. */
function Linhas({ x, y, larguras }: { x: number; y: number; larguras: number[] }) {
  return (
    <>
      {larguras.map((l, i) => (
        <rect key={i} x={x} y={y + i * 14} width={l} height="6" rx="3" className="ill-linha" />
      ))}
    </>
  )
}

export default function IlustracaoDocumentos() {
  return (
    <svg
      className="lp-ilustracao"
      viewBox="0 0 540 440"
      role="img"
      aria-label="Quatro folhas em cascata: solicitação autorizada, cotação com três propostas, ordem de compra de 26.250 reais e nota fiscal lançada"
    >
      <Folha x={8} y={8} codigo="SOL-2026-089" titulo="Solicitação">
        <text x="16" y="68" className="ill-detalhe">
          TI, 5 notebooks
        </text>
        <Linhas x={16} y={92} larguras={[60, 46, 66, 52]} />
        <g transform="translate(140 22) rotate(-8)">
          <rect width="78" height="26" rx="4" className="ill-carimbo" />
          <text x="39" y="17" textAnchor="middle" className="ill-carimbo-texto">
            Autorizada
          </text>
        </g>
      </Folha>

      <Folha x={8 + PASSO_X} y={8 + PASSO_Y} codigo="COT-2026-042" titulo="Cotação">
        <text x="16" y="68" className="ill-detalhe">
          3 propostas
        </text>
        <Linhas x={16} y={92} larguras={[58, 70, 44, 62]} />
        {/* três propostas, a vencedora em azul */}
        <rect x="136" y="18" width="80" height="8" rx="4" className="ill-linha" />
        <rect x="136" y="34" width="62" height="8" rx="4" className="ill-vencedora" />
        <rect x="136" y="50" width="72" height="8" rx="4" className="ill-linha" />
      </Folha>

      <Folha x={8 + PASSO_X * 2} y={8 + PASSO_Y * 2} codigo="OC-2026-019" titulo="Ordem de compra">
        <text x="16" y="68" className="ill-valor">
          R$ 26.250,00
        </text>
        <Linhas x={16} y={92} larguras={[64, 50, 68, 40]} />
      </Folha>

      <Folha x={8 + PASSO_X * 3} y={8 + PASSO_Y * 3} codigo="NF 000418" titulo="Nota fiscal">
        <Linhas x={16} y={66} larguras={[150, 120, 136]} />
        <rect x="16" y="118" width="44" height="22" rx="4" className="ill-etiqueta" />
        <text x="38" y="133" textAnchor="middle" className="ill-etiqueta-texto">
          XML
        </text>
        <g transform="translate(142 112)">
          <circle cx="11" cy="11" r="11" className="ill-ok" />
          <path d="M6 11.5 l3.5 3.5 l6.5 -7" className="ill-ok-marca" />
          <text x="28" y="16" className="ill-ok-texto">
            Lançada
          </text>
        </g>
      </Folha>
    </svg>
  )
}
