import { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';
import type { InformeIA } from '../../types/api';
import { formatearFecha } from '../../utils/formato';
import { TarjetaInformeIA } from './TarjetaInformeIA';

interface HistorialInformesIAProps {
  informes: InformeIA[];
  cargando: boolean;
  alVerProducto: (productoId: number) => void;
}

/**
 * Historial expandible de informes de IA anteriores con estado vacío y skeleton de carga.
 */
export function HistorialInformesIA({
  informes,
  cargando,
  alVerProducto,
}: HistorialInformesIAProps) {
  const [expandidoId, setExpandidoId] = useState<number | null>(null);

  const alternarExpansion = (id: number) => {
    setExpandidoId((actual) => (actual === id ? null : id));
  };

  return (
    <div className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] overflow-hidden">
      <div className="px-5 py-4 border-b border-lineas flex items-center justify-between gap-3">
        <h2 className="font-titulo text-lg font-semibold text-tinta">
          Informes anteriores
        </h2>
        {!cargando && informes.length > 0 && (
          <span className="text-xs text-texto-suave cifras-tabulares">
            {informes.length}{' '}
            {informes.length === 1 ? 'informe guardado' : 'informes guardados'}
          </span>
        )}
      </div>

      {cargando ? (
        <div className="divide-y divide-lineas/70 p-5 space-y-3" aria-busy="true">
          <div className="space-y-2 pb-3">
            <div className="h-3.5 w-36 rounded-md bg-lavanda animate-pulse" />
            <div className="h-4 w-4/5 rounded-md bg-lavanda/80 animate-pulse" />
          </div>
          <div className="space-y-2 pt-1">
            <div className="h-3.5 w-32 rounded-md bg-lavanda animate-pulse" />
            <div className="h-4 w-3/4 rounded-md bg-lavanda/80 animate-pulse" />
          </div>
        </div>
      ) : informes.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-lavanda text-morado">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-titulo text-base font-semibold text-tinta">
            Aún no hay informes anteriores
          </h3>
          <p className="mt-1 text-sm text-texto-suave max-w-sm mx-auto">
            Cuando generes análisis de tu tienda, quedarán guardados aquí para
            consultarlos más adelante.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-lineas/80">
          {informes.map((informe) => {
            const estaExpandido = expandidoId === informe.id;

            return (
              <div key={informe.id} className="bg-blanco-rosado">
                <button
                  type="button"
                  onClick={() => alternarExpansion(informe.id)}
                  aria-expanded={estaExpandido}
                  className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left hover:bg-lavanda/35 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-medium text-morado cifras-tabulares">
                      {formatearFecha(informe.creado)}
                      {Boolean(informe.periodo_dias) && (
                        <span className="text-texto-suave font-normal">
                          {' '}
                          · Últimos {informe.periodo_dias} días
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-tinta line-clamp-2">
                      {informe.resumen}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-morado shrink-0 whitespace-nowrap">
                    <span>{estaExpandido ? 'Ocultar' : 'Ver detalle'}</span>
                    {estaExpandido ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {estaExpandido && (
                  <div className="px-5 pb-5 pt-2 border-t border-lineas/60 bg-lavanda/20">
                    <TarjetaInformeIA
                      informe={informe}
                      alVerProducto={alVerProducto}
                      sinContenedorExterno
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
