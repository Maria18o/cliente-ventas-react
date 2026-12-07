import { ArrowRight, CalendarDays } from 'lucide-react';
import type { InformeIA } from '../../types/api';
import { formatearFecha } from '../../utils/formato';
import { EtiquetaPrioridad } from './EtiquetaPrioridad';

interface TarjetaInformeIAProps {
  informe: InformeIA;
  alVerProducto: (productoId: number) => void;
  sinContenedorExterno?: boolean;
}

/**
 * Muestra la fecha, el resumen y la lista de recomendaciones de un informe generado con IA.
 */
export function TarjetaInformeIA({
  informe,
  alVerProducto,
  sinContenedorExterno = false,
}: TarjetaInformeIAProps) {
  const recomendaciones = Array.isArray(informe.recomendaciones)
    ? informe.recomendaciones
    : [];

  const contenido = (
    <div className="space-y-5">
      {/* Encabezado con fecha y metadatos limpios */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-lineas">
        <div className="flex items-center gap-2 text-xs text-texto-suave cifras-tabulares">
          <CalendarDays className="h-4 w-4 text-morado shrink-0" aria-hidden="true" />
          <span className="font-medium text-tinta">
            {formatearFecha(informe.creado)}
          </span>
          {Boolean(informe.periodo_dias) && (
            <>
              <span aria-hidden="true">·</span>
              <span>Últimos {informe.periodo_dias} días</span>
            </>
          )}
        </div>

        <span className="text-xs text-texto-suave cifras-tabulares">
          {recomendaciones.length}{' '}
          {recomendaciones.length === 1 ? 'recomendación' : 'recomendaciones'}
        </span>
      </div>

      {/* Resumen ejecutivo */}
      <div className="space-y-1.5">
        <h2 className="font-titulo text-lg sm:text-xl font-semibold text-tinta">
          Resumen del análisis
        </h2>
        <p className="text-sm sm:text-base text-tinta/90 leading-relaxed whitespace-pre-line">
          {informe.resumen}
        </p>
      </div>

      {/* Lista de recomendaciones */}
      <div className="space-y-3">
        <h3 className="font-titulo text-base font-semibold text-tinta">
          Recomendaciones
        </h3>

        {recomendaciones.length === 0 ? (
          <p className="rounded-xl border border-lineas bg-lavanda/40 px-4 py-3 text-sm text-texto-suave">
            Este informe no incluye recomendaciones específicas.
          </p>
        ) : (
          <ul className="divide-y divide-lineas rounded-xl border border-lineas bg-lavanda/25 overflow-hidden">
            {recomendaciones.map((rec, indice) => (
              <li
                key={`${informe.id}-rec-${indice}`}
                className="p-4 bg-blanco-rosado/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <EtiquetaPrioridad prioridad={rec.prioridad} />
                    <span className="text-sm font-semibold text-tinta">
                      {rec.producto ? rec.producto : 'Tienda en general'}
                    </span>
                  </div>
                  <p className="text-sm text-texto-suave leading-relaxed">
                    {rec.accion}
                  </p>
                </div>

                {rec.producto_id !== null && rec.producto_id !== undefined && (
                  <button
                    type="button"
                    onClick={() => alVerProducto(rec.producto_id as number)}
                    className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl border border-lineas bg-blanco-rosado px-3.5 py-2 text-xs font-medium text-morado hover:bg-lavanda hover:text-morado-oscuro transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Ver producto</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  if (sinContenedorExterno) {
    return contenido;
  }

  return (
    <div className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] p-5 sm:p-6">
      {contenido}
    </div>
  );
}
