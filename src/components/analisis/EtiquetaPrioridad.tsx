import type { PrioridadRecomendacion } from '../../types/api';

interface EtiquetaPrioridadProps {
  prioridad: PrioridadRecomendacion;
}

const ESTILOS_PRIORIDAD: Record<
  PrioridadRecomendacion,
  { clase: string; etiqueta: string }
> = {
  alta: {
    clase: 'bg-coral text-tinta border-coral',
    etiqueta: 'Prioridad alta',
  },
  media: {
    clase: 'bg-morado-medio text-blanco-rosado border-morado-medio',
    etiqueta: 'Prioridad media',
  },
  baja: {
    clase: 'bg-lila text-tinta border-lila',
    etiqueta: 'Prioridad baja',
  },
};

/**
 * Etiqueta visual de prioridad para cada recomendación del análisis con IA.
 */
export function EtiquetaPrioridad({ prioridad }: EtiquetaPrioridadProps) {
  const configuracion =
    ESTILOS_PRIORIDAD[prioridad] ?? ESTILOS_PRIORIDAD.media;

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${configuracion.clase}`}
    >
      {configuracion.etiqueta}
    </span>
  );
}
