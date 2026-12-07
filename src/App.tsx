import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import { SeccionAnalisisIA } from './components/analisis/SeccionAnalisisIA';
import { PantallaLogin } from './components/auth/PantallaLogin';
import { SeccionClientes } from './components/clientes/SeccionClientes';
import { SeccionGraficos } from './components/graficos/SeccionGraficos';
import { MarcoAplicacion } from './components/layout/MarcoAplicacion';
import { SeccionProductos } from './components/productos/SeccionProductos';
import { SeccionVentas } from './components/ventas/SeccionVentas';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { SeccionActiva } from './types/api';

function ContenidoPrincipal() {
  const { estaAutenticado } = useAuth();
  const [seccionActiva, setSeccionActiva] = useState<SeccionActiva>('productos');
  const [productoDestacadoId, setProductoDestacadoId] = useState<number | null>(
    null
  );

  if (!estaAutenticado) {
    return <PantallaLogin />;
  }

  const irAProducto = (productoId: number) => {
    setProductoDestacadoId(productoId);
    setSeccionActiva('productos');
  };

  return (
    <MarcoAplicacion
      seccionActiva={seccionActiva}
      alCambiarSeccion={(seccion) => {
        setProductoDestacadoId(null);
        setSeccionActiva(seccion);
      }}
    >
      {seccionActiva === 'productos' && (
        <SeccionProductos
          productoDestacadoId={productoDestacadoId}
          alLimpiarProductoDestacado={() => setProductoDestacadoId(null)}
        />
      )}
      {seccionActiva === 'clientes' && <SeccionClientes />}
      {seccionActiva === 'ventas' && <SeccionVentas />}
      {seccionActiva === 'graficos' && <SeccionGraficos />}
      {seccionActiva === 'analisis-ia' && (
        <SeccionAnalisisIA alIrAProducto={irAProducto} />
      )}
    </MarcoAplicacion>
  );
}

/**
 * Componente raíz de Punto Norte Market.
 */
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ContenidoPrincipal />
      </AuthProvider>
    </MotionConfig>
  );
}
