import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ErrorApi, normalizarLista } from '../../services/apiClient';
import type { InformeIA, RespuestaPaginada } from '../../types/api';
import { AlertaMensaje } from '../ui/AlertaMensaje';
import { Boton } from '../ui/Boton';
import { HistorialInformesIA } from './HistorialInformesIA';
import { TarjetaInformeIA } from './TarjetaInformeIA';

interface SeccionAnalisisIAProps {
  alIrAProducto: (productoId: number) => void;
}

/**
 * Ordena los informes por fecha de creación, del más nuevo al más antiguo.
 */
function ordenarPorMasReciente(lista: InformeIA[]): InformeIA[] {
  return [...lista].sort((a, b) => {
    const tiempoA = new Date(a.creado).getTime();
    const tiempoB = new Date(b.creado).getTime();
    if (Number.isNaN(tiempoA) || Number.isNaN(tiempoB)) {
      return b.id - a.id;
    }
    return tiempoB - tiempoA;
  });
}

/**
 * Skeleton para la tarjeta de resultado mientras se genera el análisis con IA.
 */
function EsqueletoResultadoIA() {
  return (
    <div
      aria-busy="true"
      aria-label="Generando análisis de la tienda"
      className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] p-5 sm:p-6 space-y-5"
    >
      <div className="flex items-center justify-between pb-4 border-b border-lineas">
        <div className="h-4 w-44 rounded-md bg-lavanda animate-pulse" />
        <div className="h-4 w-28 rounded-md bg-lavanda animate-pulse" />
      </div>

      <div className="space-y-2.5">
        <div className="h-5 w-48 rounded-md bg-lavanda animate-pulse" />
        <div className="h-4 w-full rounded-md bg-lavanda/80 animate-pulse" />
        <div className="h-4 w-5/6 rounded-md bg-lavanda/80 animate-pulse" />
      </div>

      <div className="space-y-3 pt-1">
        <div className="h-4 w-36 rounded-md bg-lavanda animate-pulse" />
        <div className="rounded-xl border border-lineas divide-y divide-lineas">
          {[0, 1, 2].map((indice) => (
            <div key={indice} className="p-4 space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="h-5 w-24 rounded-lg bg-lavanda animate-pulse" />
                <div className="h-4 w-40 rounded-md bg-lavanda animate-pulse" />
              </div>
              <div className="h-4 w-3/4 rounded-md bg-lavanda/75 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Sección "Análisis con IA" que consulta /api/informes-ia/ y genera nuevos análisis con /api/informes-ia/generar/.
 */
export function SeccionAnalisisIA({ alIrAProducto }: SeccionAnalisisIAProps) {
  const { api } = useAuth();

  const [informes, setInformes] = useState<InformeIA[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [generando, setGenerando] = useState(false);

  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [errorGeneracion, setErrorGeneracion] = useState<string | null>(null);

  const cargarInformes = useCallback(async () => {
    setCargandoHistorial(true);
    setErrorCarga(null);
    try {
      const datos = await api.get<InformeIA[] | RespuestaPaginada<InformeIA>>(
        '/api/informes-ia/'
      );
      setInformes(ordenarPorMasReciente(normalizarLista(datos)));
    } catch (err) {
      if (err instanceof ErrorApi) {
        setErrorCarga(err.message);
      } else {
        setErrorCarga('No fue posible cargar el historial de análisis.');
      }
    } finally {
      setCargandoHistorial(false);
    }
  }, [api]);

  useEffect(() => {
    void cargarInformes();
  }, [cargarInformes]);

  const analizarTienda = async () => {
    setErrorGeneracion(null);
    setGenerando(true);

    try {
      const nuevoInforme = await api.post<InformeIA>('/api/informes-ia/generar/');
      setInformes((prev) =>
        ordenarPorMasReciente([
          nuevoInforme,
          ...prev.filter((item) => item.id !== nuevoInforme.id),
        ])
      );
    } catch (err) {
      if (err instanceof ErrorApi) {
        // Muestra tal cual el mensaje "detail" devuelto por la API (429, 502, 503, 504, etc.)
        setErrorGeneracion(err.message);
      } else {
        setErrorGeneracion('No se pudo generar el análisis en este momento.');
      }
    } finally {
      setGenerando(false);
    }
  };

  // El informe más reciente se destaca arriba; los demás pasan al historial expandible
  const informeActual = informes[0] ?? null;
  const informesAnteriores = useMemo(() => informes.slice(1), [informes]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Cabecera de sección */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-titulo text-2xl sm:text-3xl font-semibold text-tinta">
            Análisis con IA
          </h1>
          <p className="mt-1 text-sm text-texto-suave">
            Obtén recomendaciones prácticas sobre inventario y ventas de tu tienda.
          </p>
        </div>

        <Boton
          variante="coral"
          onClick={() => void analizarTienda()}
          cargando={generando}
          disabled={generando}
          icono={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
        >
          {generando ? 'Analizando tienda...' : 'Analizar mi tienda'}
        </Boton>
      </div>

      {errorGeneracion && (
        <AlertaMensaje
          mensaje={errorGeneracion}
          alCerrar={() => setErrorGeneracion(null)}
        />
      )}

      {errorCarga && (
        <AlertaMensaje
          mensaje={errorCarga}
          alCerrar={() => setErrorCarga(null)}
        />
      )}

      {/* Área de resultado principal */}
      {generando ? (
        <EsqueletoResultadoIA />
      ) : (
        informeActual && (
          <motion.div
            key={informeActual.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <TarjetaInformeIA
              informe={informeActual}
              alVerProducto={alIrAProducto}
            />
          </motion.div>
        )
      )}

      {/* Historial de informes anteriores */}
      <HistorialInformesIA
        informes={informesAnteriores}
        cargando={cargandoHistorial}
        alVerProducto={alIrAProducto}
      />

      <p className="text-xs text-texto-suave text-center pt-1">
        Sugerencias generadas por IA. Revísalas antes de decidir.
      </p>
    </motion.section>
  );
}
