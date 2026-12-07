import type { DetalleVenta, Producto, Venta } from '../../types/api';

export type RangoFechas = '7d' | '30d' | 'todo';

export interface DatoProductoTop {
  nombre: string;
  nombreCorto: string;
  cantidad: number;
  totalVendido: number;
}

export interface DatoVentaPorDia {
  fechaClave: string;
  etiqueta: string;
  total: number;
  cantidadVentas: number;
}

export interface DatoDistribucion {
  nombre: string;
  total: number;
  porcentaje: number;
}

const formateadorDiaCorto = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
});

/**
 * Filtra las ventas según el rango seleccionado (últimos 7 días, últimos 30 días o todo).
 */
export function filtrarVentasPorRango(
  ventas: Venta[],
  rango: RangoFechas
): Venta[] {
  if (rango === 'todo') return ventas;

  const dias = rango === '7d' ? 7 : 30;
  const limite = new Date();
  limite.setHours(0, 0, 0, 0);
  limite.setDate(limite.getDate() - (dias - 1));
  const tiempoLimite = limite.getTime();

  return ventas.filter((venta) => {
    const fecha = new Date(venta.fecha);
    if (Number.isNaN(fecha.getTime())) return false;
    return fecha.getTime() >= tiempoLimite;
  });
}

/**
 * Extrae el nombre legible de la categoría de un producto si existe en los datos.
 */
function obtenerNombreCategoria(
  producto: Producto | undefined
): string | null {
  if (!producto || !producto.categoria) return null;

  if (typeof producto.categoria === 'string') {
    const limpio = producto.categoria.trim();
    return limpio || null;
  }

  if (
    typeof producto.categoria === 'object' &&
    typeof producto.categoria.nombre === 'string'
  ) {
    const limpio = producto.categoria.nombre.trim();
    return limpio || null;
  }

  return null;
}

/**
 * Obtiene los detalles normalizados de una lista de ventas, usando el mapa de detalles sueltos si es necesario.
 */
function obtenerDetallesDeVentas(
  ventas: Venta[],
  detallesPorVenta: Map<number, DetalleVenta[]>
): DetalleVenta[] {
  const resultado: DetalleVenta[] = [];

  for (const venta of ventas) {
    const anidados = Array.isArray(venta.detalles)
      ? venta.detalles.filter(
          (d): d is DetalleVenta => typeof d === 'object' && d !== null
        )
      : [];

    if (anidados.length > 0) {
      resultado.push(...anidados);
    } else {
      const externos = detallesPorVenta.get(venta.id);
      if (externos && externos.length > 0) {
        resultado.push(...externos);
      }
    }
  }

  return resultado;
}

/**
 * Calcula los 5 productos más vendidos por cantidad a partir de las ventas filtradas.
 */
export function calcularTopProductos(
  ventas: Venta[],
  productos: Producto[],
  detallesPorVenta: Map<number, DetalleVenta[]>
): DatoProductoTop[] {
  const mapaProductos = new Map(productos.map((p) => [p.id, p]));
  const detalles = obtenerDetallesDeVentas(ventas, detallesPorVenta);
  const acumulado = new Map<
    string,
    { nombre: string; cantidad: number; totalVendido: number }
  >();

  for (const detalle of detalles) {
    const idProd =
      typeof detalle.producto === 'object' && detalle.producto !== null
        ? detalle.producto.id
        : detalle.producto;

    const prodCatalogo = mapaProductos.get(idProd);
    const nombre =
      (typeof detalle.producto === 'object' && detalle.producto?.nombre) ||
      prodCatalogo?.nombre ||
      `Producto #${idProd}`;

    const clave = String(idProd ?? nombre);
    const cantidad = Number(detalle.cantidad) || 0;
    const subtotal =
      Number(detalle.subtotal) ||
      cantidad * (Number(detalle.precio_unitario) || 0);

    const actual = acumulado.get(clave) ?? {
      nombre,
      cantidad: 0,
      totalVendido: 0,
    };

    actual.cantidad += cantidad;
    actual.totalVendido += subtotal;
    acumulado.set(clave, actual);
  }

  return Array.from(acumulado.values())
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 5)
    .map((item) => ({
      ...item,
      nombreCorto:
        item.nombre.length > 18 ? `${item.nombre.slice(0, 16)}…` : item.nombre,
    }));
}

/**
 * Agrupa el total monetario de ventas por día calendario en orden cronológico.
 */
export function calcularVentasPorDia(ventas: Venta[]): DatoVentaPorDia[] {
  const acumulado = new Map<
    string,
    { fechaClave: string; etiqueta: string; total: number; cantidadVentas: number }
  >();

  for (const venta of ventas) {
    const fecha = new Date(venta.fecha);
    if (Number.isNaN(fecha.getTime())) continue;

    // Clave local YYYY-MM-DD para agrupar correctamente según la zona horaria del usuario
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    const fechaClave = `${anio}-${mes}-${dia}`;

    const actual = acumulado.get(fechaClave) ?? {
      fechaClave,
      etiqueta: formateadorDiaCorto.format(fecha),
      total: 0,
      cantidadVentas: 0,
    };

    actual.total += Number(venta.total) || 0;
    actual.cantidadVentas += 1;
    acumulado.set(fechaClave, actual);
  }

  return Array.from(acumulado.values()).sort((a, b) =>
    a.fechaClave.localeCompare(b.fechaClave)
  );
}

/**
 * Agrupa las ventas por categoría de producto, o por producto si no existen categorías definidas.
 */
export function calcularDistribucionVentas(
  ventas: Venta[],
  productos: Producto[],
  detallesPorVenta: Map<number, DetalleVenta[]>
): { modo: 'categoria' | 'producto'; datos: DatoDistribucion[] } {
  const mapaProductos = new Map(productos.map((p) => [p.id, p]));
  const detalles = obtenerDetallesDeVentas(ventas, detallesPorVenta);

  // Detecta si al menos un producto tiene categoría definida
  const existenCategorias = productos.some(
    (p) => obtenerNombreCategoria(p) !== null
  );

  const acumulado = new Map<string, number>();

  for (const detalle of detalles) {
    const idProd =
      typeof detalle.producto === 'object' && detalle.producto !== null
        ? detalle.producto.id
        : detalle.producto;

    const prodCatalogo = mapaProductos.get(idProd);
    const nombreProd =
      (typeof detalle.producto === 'object' && detalle.producto?.nombre) ||
      prodCatalogo?.nombre ||
      `Producto #${idProd}`;

    const clave = existenCategorias
      ? obtenerNombreCategoria(prodCatalogo) ?? 'Sin categoría'
      : nombreProd;

    const cantidad = Number(detalle.cantidad) || 0;
    const subtotal =
      Number(detalle.subtotal) ||
      cantidad * (Number(detalle.precio_unitario) || 0);

    acumulado.set(clave, (acumulado.get(clave) ?? 0) + subtotal);
  }

  const ordenados = Array.from(acumulado.entries())
    .map(([nombre, total]) => ({ nombre, total }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  // Agrupa el resto en "Otros" si hay más de 6 porciones para mantener clara la torta
  const limitePorciones = 6;
  const agrupados =
    ordenados.length > limitePorciones
      ? [
          ...ordenados.slice(0, limitePorciones - 1),
          {
            nombre: 'Otros',
            total: ordenados
              .slice(limitePorciones - 1)
              .reduce((suma, item) => suma + item.total, 0),
          },
        ]
      : ordenados;

  const sumaTotal = agrupados.reduce((acc, item) => acc + item.total, 0);

  return {
    modo: existenCategorias ? 'categoria' : 'producto',
    datos: agrupados.map((item) => ({
      nombre: item.nombre,
      total: Number(item.total.toFixed(2)),
      porcentaje: sumaTotal > 0 ? (item.total / sumaTotal) * 100 : 0,
    })),
  };
}
