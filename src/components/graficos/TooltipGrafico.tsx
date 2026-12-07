import type { ReactNode } from 'react';

interface TooltipGraficoProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    payload?: Record<string, unknown>;
  }>;
  formatearValor?: (valor: number, item?: Record<string, unknown>) => string;
  renderExtra?: (item: Record<string, unknown>) => ReactNode;
}

/**
 * Tooltip reutilizable para Recharts alineado con la paleta de Punto Norte Market.
 */
export function TooltipGrafico({
  active,
  label,
  payload,
  formatearValor,
  renderExtra,
}: TooltipGraficoProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const entrada = payload[0];
  const datosItem = entrada.payload ?? {};
  const valorNumerico = Number(entrada.value ?? 0);
  const textoValor = formatearValor
    ? formatearValor(valorNumerico, datosItem)
    : String(valorNumerico);

  return (
    <div className="rounded-xl border border-lineas bg-blanco-rosado px-3.5 py-2.5 shadow-[var(--shadow-tarjeta)] text-xs text-tinta max-w-xs">
      {(label || entrada.name) && (
        <p className="font-semibold text-tinta mb-1 break-words">
          {label || String(datosItem.nombre ?? entrada.name)}
        </p>
      )}
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: entrada.color || '#663a87' }}
          aria-hidden="true"
        />
        <span className="text-texto-suave">{entrada.name}:</span>
        <span className="font-semibold text-tinta cifras-tabulares">
          {textoValor}
        </span>
      </div>
      {renderExtra && (
        <div className="mt-1 text-texto-suave cifras-tabulares">
          {renderExtra(datosItem)}
        </div>
      )}
    </div>
  );
}
