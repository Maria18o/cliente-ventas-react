import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { ErrorApi, normalizarLista } from '../../services/apiClient';
import type {
  DetalleVenta,
  Producto,
  RespuestaPaginada,
  Venta,
} from '../../types/api';
import { formatearMoneda } from '../../utils/formato';
import { AlertaMensaje } from '../ui/AlertaMensaje';
import { Boton } from '../ui/Boton';
import {
  calcularDistribucionVentas,
  calcularTopProductos,
  calcularVentasPorDia,
  filtrarVentasPorRango,
  type RangoFechas,
} from './procesarDatosGraficos';
import { TooltipGrafico } from './TooltipGrafico';

const COLORES_TORTA = [
  '#663a87', // morado principal
  '#e9798d', // coral
  '#8870b1', // morado medio
  '#43245f', // morado oscuro
  '#c9c1e8', // lila
  '#b55d78', // rosa oscuro armónico
];

const OPCIONES_RANGO: Array<{ id: RangoFechas; etiqueta: string }> = [
  { id: '7d', etiqueta: 'Últimos 7 días' },
  { id: '30d', etiqueta: 'Últimos 30 días' },
  { id: 'todo', etiqueta: 'Todo' },
];

/**
 * Esqueletos de carga para los tres paneles de gráficos.
 */
function EsqueletoGraficos() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando gráficos">
      <div className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] p-5 sm:p-6 space-y-4">
        <div className="h-5 w-52 rounded-md bg-lavanda animate-pulse" />
        <div className="h-64 w-full rounded-xl bg-lavanda/70 animate-pulse" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] p-5 sm:p-6 space-y-4"
          >
            <div className="h-5 w-48 rounded-md bg-lavanda animate-pulse" />
            <div className="h-64 w-full rounded-xl bg-lavanda/70 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Sección "Gráficos" con visualizaciones interactivas en Recharts usando los datos existentes de productos y ventas.
 */
export function SeccionGraficos() {
  const { api } = useAuth();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [detallesSueltos, setDetallesSueltos] = useState<DetalleVenta[]>([]);
  const [rango, setRango] = useState<RangoFechas>('30d');

  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorCarga(null);

    try {
      const [resProductos, resVentas] = await Promise.all([
        api.get<Producto[] | RespuestaPaginada<Producto>>('/api/productos/'),
        api.get<Venta[] | RespuestaPaginada<Venta>>('/api/ventas/'),
      ]);

      const listaProductos = normalizarLista(resProductos);
      const listaVentas = normalizarLista(resVentas);

      // Si /api/ventas/ no incluye los detalles anidados completos, los consultamos de /api/detalles-venta/
      const faltanDetallesAnidados = listaVentas.some(
        (venta) =>
          !Array.isArray(venta.detalles) ||
          venta.detalles.some((item) => typeof item !== 'object' || item === null)
      );

      let listaDetalles: DetalleVenta[] = [];
      if (faltanDetallesAnidados && listaVentas.length > 0) {
        const resDetalles = await api.get<
          DetalleVenta[] | RespuestaPaginada<DetalleVenta>
        >('/api/detalles-venta/');
        listaDetalles = normalizarLista(resDetalles);
      }

      setProductos(listaProductos);
      setVentas(listaVentas);
      setDetallesSueltos(listaDetalles);
    } catch (err) {
      if (err instanceof ErrorApi) {
        setErrorCarga(err.message);
      } else {
        setErrorCarga('No fue posible cargar los datos para los gráficos.');
      }
    } finally {
      setCargando(false);
    }
  }, [api]);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  const detallesPorVenta = useMemo(() => {
    const mapa = new Map<number, DetalleVenta[]>();
    for (const detalle of detallesSueltos) {
      const lista = mapa.get(detalle.venta) ?? [];
      lista.push(detalle);
      mapa.set(detalle.venta, lista);
    }
    return mapa;
  }, [detallesSueltos]);

  const ventasFiltradas = useMemo(
    () => filtrarVentasPorRango(ventas, rango),
    [ventas, rango]
  );

  const topProductos = useMemo(
    () => calcularTopProductos(ventasFiltradas, productos, detallesPorVenta),
    [ventasFiltradas, productos, detallesPorVenta]
  );

  const ventasPorDia = useMemo(
    () => calcularVentasPorDia(ventasFiltradas),
    [ventasFiltradas]
  );

  const distribucion = useMemo(
    () => calcularDistribucionVentas(ventasFiltradas, productos, detallesPorVenta),
    [ventasFiltradas, productos, detallesPorVenta]
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Cabecera y controles de filtro */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-titulo text-2xl sm:text-3xl font-semibold text-tinta">
            Gráficos
          </h1>
          <p className="mt-1 text-sm text-texto-suave">
            Visualiza el comportamiento de tus ventas y productos más vendidos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex items-center gap-1 rounded-xl bg-blanco-rosado p-1 border border-lineas"
            role="group"
            aria-label="Filtrar por rango de fechas"
          >
            {OPCIONES_RANGO.map((opcion) => (
              <button
                key={opcion.id}
                type="button"
                onClick={() => setRango(opcion.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  rango === opcion.id
                    ? 'bg-morado text-blanco-rosado'
                    : 'text-texto-suave hover:text-tinta hover:bg-lavanda/60'
                }`}
              >
                {opcion.etiqueta}
              </button>
            ))}
          </div>

          <Boton
            variante="secundario"
            onClick={() => void cargarDatos()}
            cargando={cargando}
            icono={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Actualizar
          </Boton>
        </div>
      </div>

      {errorCarga && (
        <AlertaMensaje
          mensaje={errorCarga}
          alCerrar={() => setErrorCarga(null)}
        />
      )}

      {cargando ? (
        <EsqueletoGraficos />
      ) : ventasFiltradas.length === 0 ? (
        <div className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] px-6 py-14 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-lavanda text-morado">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-titulo text-lg font-semibold text-tinta">
            {ventas.length === 0
              ? 'Aún no hay ventas para graficar'
              : 'Sin ventas en este rango'}
          </h2>
          <p className="mt-1 text-sm text-texto-suave max-w-md mx-auto">
            {ventas.length === 0
              ? 'Registra ventas en la tienda para ver el resumen visual de productos y montos diarios.'
              : 'No se encontraron ventas dentro del período seleccionado. Prueba ampliando el filtro a todo el historial.'}
          </p>
          {ventas.length > 0 && rango !== 'todo' && (
            <div className="mt-5">
              <Boton variante="coral" onClick={() => setRango('todo')}>
                Ver todo el historial
              </Boton>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1. Gráfico de línea: Total de ventas por día */}
          <article className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] p-5 sm:p-6 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4">
              <h2 className="font-titulo text-lg sm:text-xl font-semibold text-tinta">
                Total de ventas por día
              </h2>
              <p className="text-xs text-texto-suave cifras-tabulares">
                {ventasFiltradas.length}{' '}
                {ventasFiltradas.length === 1 ? 'venta' : 'ventas'} en el período
              </p>
            </div>

            {ventasPorDia.length === 0 ? (
              <p className="py-16 text-center text-sm text-texto-suave">
                No hay fechas válidas para mostrar en la serie diaria.
              </p>
            ) : (
              <div className="h-72 sm:h-80 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={ventasPorDia}
                    margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
                  >
                    <CartesianGrid stroke="#d9c9e4" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="etiqueta"
                      tick={{ fill: '#776681', fontSize: 12 }}
                      axisLine={{ stroke: '#d9c9e4' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#776681', fontSize: 12 }}
                      axisLine={{ stroke: '#d9c9e4' }}
                      tickLine={false}
                      width={72}
                      tickFormatter={(valor: number) => formatearMoneda(valor)}
                    />
                    <Tooltip
                      content={
                        <TooltipGrafico
                          formatearValor={(valor) => formatearMoneda(valor)}
                          renderExtra={(item) => {
                            const cant = Number(item.cantidadVentas ?? 0);
                            return `${cant} ${
                              cant === 1 ? 'venta registrada' : 'ventas registradas'
                            }`;
                          }}
                        />
                      }
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', color: '#332344' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total vendido"
                      stroke="#663a87"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#e9798d', stroke: '#663a87', strokeWidth: 1.5 }}
                      activeDot={{ r: 6, fill: '#e9798d', stroke: '#43245f', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </article>

          {/* Fila inferior: Barras + Torta */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* 2. Gráfico de barras: Los 5 productos más vendidos (por cantidad) */}
            <article className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] p-5 sm:p-6 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4">
                <h2 className="font-titulo text-lg sm:text-xl font-semibold text-tinta">
                  5 productos más vendidos
                </h2>
                <p className="text-xs text-texto-suave">Por cantidad</p>
              </div>

              {topProductos.length === 0 ? (
                <p className="py-16 text-center text-sm text-texto-suave">
                  Las ventas de este período no tienen detalles de productos.
                </p>
              ) : (
                <div className="h-72 sm:h-80 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={topProductos}
                      margin={{ top: 10, right: 12, left: 0, bottom: 16 }}
                    >
                      <CartesianGrid stroke="#d9c9e4" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="nombreCorto"
                        tick={{ fill: '#776681', fontSize: 12 }}
                        axisLine={{ stroke: '#d9c9e4' }}
                        tickLine={false}
                        interval={0}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#776681', fontSize: 12 }}
                        axisLine={{ stroke: '#d9c9e4' }}
                        tickLine={false}
                        width={42}
                      />
                      <Tooltip
                        content={
                          <TooltipGrafico
                            formatearValor={(valor) =>
                              `${valor} ${valor === 1 ? 'unidad' : 'unidades'}`
                            }
                            renderExtra={(item) => {
                              const monto = Number(item.totalVendido ?? 0);
                              return `Ingresos: ${formatearMoneda(monto)}`;
                            }}
                          />
                        }
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px', color: '#332344' }}
                      />
                      <Bar
                        dataKey="cantidad"
                        name="Unidades vendidas"
                        fill="#e9798d"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={52}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>

            {/* 3. Gráfico de torta: Ventas por categoría o por producto */}
            <article className="rounded-2xl bg-blanco-rosado border border-lineas shadow-[var(--shadow-tarjeta)] p-5 sm:p-6 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4">
                <h2 className="font-titulo text-lg sm:text-xl font-semibold text-tinta">
                  {distribucion.modo === 'categoria'
                    ? 'Ventas por categoría'
                    : 'Ventas por producto'}
                </h2>
                <p className="text-xs text-texto-suave">Participación en ingresos</p>
              </div>

              {distribucion.datos.length === 0 ? (
                <p className="py-16 text-center text-sm text-texto-suave">
                  No hay montos por artículo disponibles para mostrar la distribución.
                </p>
              ) : (
                <div className="h-72 sm:h-80 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={distribucion.datos}
                        dataKey="total"
                        nameKey="nombre"
                        cx="50%"
                        cy="46%"
                        innerRadius="42%"
                        outerRadius="72%"
                        paddingAngle={2}
                      >
                        {distribucion.datos.map((entrada, indice) => (
                          <Cell
                            key={entrada.nombre}
                            fill={COLORES_TORTA[indice % COLORES_TORTA.length]}
                            stroke="#fffaff"
                            strokeWidth={2}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={
                          <TooltipGrafico
                            formatearValor={(valor) => formatearMoneda(valor)}
                            renderExtra={(item) => {
                              const pct = Number(item.porcentaje ?? 0);
                              return `${pct.toFixed(1)}% del total`;
                            }}
                          />
                        }
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px', color: '#332344' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>
          </div>
        </div>
      )}
    </motion.section>
  );
}
