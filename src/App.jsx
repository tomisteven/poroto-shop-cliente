import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import Stock from './pages/Stock';
import Users from './pages/Users';
import Statistics from './pages/Statistics';
import Impuestos from './pages/Impuestos';
import DailySales from './pages/DailySales';
import RVentas from './pages/RVentas';
import Gestion from './pages/Gestion';
import Clientes from './pages/Clientes';
import ClienteHistorial from './pages/ClienteHistorial';
import Proveedores from './pages/Proveedores';
import OrdenesCompra from './pages/OrdenesCompra';
import Gastos from './pages/Gastos';
import GastosFijos from './pages/GastosFijos';
import Budgets from './pages/Budgets';
import RedirectCatalogo from './pages/RedirectCatalogo';
import Promociones from './pages/Promociones';
import Asistente from './pages/Asistente';
import AIHistory from './pages/AIHistory';
import Orders from './pages/Orders';
import Calendario from './pages/Calendario';
import Afiliados from './pages/Afiliados';
import AIHub from './pages/AIHub';
import AnalisisVentas from './pages/AnalisisVentas';
import PreguntarIA from './pages/PreguntarIA';
import AnalizarProductos from './pages/AnalizarProductos';
import Configuracion from './pages/Configuracion';
import Facturacion from './pages/Facturacion';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#171412',
                color: '#f6f1e7',
                border: '1px solid #2a2521',
                borderRadius: '14px',
                boxShadow: '0 18px 40px -20px rgba(0,0,0,0.9)',
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '13px',
                fontWeight: 500
              }
            }}
          />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/catalogo" element={<RedirectCatalogo />} />
            <Route path="/analisis-ventas" element={<ProtectedRoute><AnalisisVentas /></ProtectedRoute>} />

            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="pos" element={<POS />} />
              <Route path="products" element={<Products />} />
              <Route path="categories" element={<Categories />} />
              <Route path="sales" element={<Sales />} />
              <Route path="reports" element={<Reports />} />
              <Route path="stock" element={<Stock />} />
              <Route path="statistics" element={<Statistics />} />
              <Route path="impuestos" element={<Impuestos />} />
              <Route path="statistics/day/:date" element={<DailySales />} />
              <Route path="rventas" element={<RVentas />} />
              <Route path="gestion" element={<Gestion />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="clientes/:id" element={<ClienteHistorial />} />
              <Route path="proveedores" element={<Proveedores />} />
              <Route path="ordenes-compra" element={<OrdenesCompra />} />
              <Route path="gastos" element={<Gastos />} />
              <Route path="gastos-fijos" element={<GastosFijos />} />
              <Route path="presupuestos" element={<Budgets />} />
              <Route path="promociones" element={<Promociones />} />
              <Route path="asistente" element={<Asistente />} />
              <Route path="ai-history" element={<AIHistory />} />
              <Route path="orders" element={<Orders />} />
              <Route path="calendario" element={<Calendario />} />
              <Route path="afiliados" element={<Afiliados />} />
              <Route path="ai-hub" element={<AIHub />} />
              <Route path="preguntar-ia" element={<PreguntarIA />} />
              <Route path="analisis-productos" element={<AnalizarProductos />} />
              
              <Route path="users" element={
                <ProtectedRoute requireAdmin={true}>
                  <Users />
                </ProtectedRoute>
              } />
              <Route path="configuracion" element={
                <ProtectedRoute requireAdmin={true}>
                  <Configuracion />
                </ProtectedRoute>
              } />
              <Route path="facturacion" element={
                <ProtectedRoute requireAdmin={true}>
                  <Facturacion />
                </ProtectedRoute>
              } />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
