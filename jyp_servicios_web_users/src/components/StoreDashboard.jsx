import React, { useState, useEffect } from "react";
import PageShell from "./common/PageShell";
import { motion } from "framer-motion";
import {
  Wrench, CalendarCheck, Store, CheckCircle, Clock,
  ArrowUpRight, MessageSquare, User, ExternalLink, Sparkles,
} from "lucide-react";
import { storeService, messageService, serviceService } from "../services/api";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { TechLoader } from "./common/TechLoader";
import toast from "react-hot-toast";
import { getAppointmentStatus } from "../config/status";
import ServicesModule from "./ServicesModule";

const StoreDashboard = () => {
  const navigate = useNavigate();
  const { socketService } = useSocket();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [store, setStore] = useState(null);
  const [branchId, setBranchId] = useState(user.branchId || null);
  const [appointments, setAppointments] = useState([]);
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasStore, setHasStore] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (!socketService) return;
    const unsubMsg = socketService.on("receive_message", fetchDashboardData);
    const unsubAppt = socketService.on("appointment_created", fetchDashboardData);
    return () => {
      unsubMsg?.();
      unsubAppt?.();
    };
  }, [socketService]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      /* Se resuelve la sucursal real del usuario porque el JWT no siempre
         incluye branchId. */
      let id = user.branchId;
      let myStore = null;
      try {
        const myStoreResp = await storeService.getMyStore();
        myStore = myStoreResp.data?.resultado || null;
        if (myStore?.id) id = myStore.id;
      } catch (err) {
        if (err.response?.status !== 404) console.warn("No se pudo resolver my-store:", err.message);
      }

      if (!id) {
        const branchesResp = await storeService.getBranches().catch(() => null);
        const branches = Array.isArray(branchesResp?.data?.resultado) ? branchesResp.data.resultado : [];
        const uid = user.id || user.userId;
        myStore = branches.find((s) => String(s.user_id) === String(uid)) || null;
        id = myStore?.id;
      }

      if (!id) {
        setHasStore(false);
        return;
      }

      setHasStore(true);
      setBranchId(id);
      setStore(myStore);
      if (myStore?.name) {
        const updatedUser = { ...user, branchId: id, branchName: myStore.name };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        window.dispatchEvent(new CustomEvent("jyp:user-updated", { detail: updatedUser }));
      }

      const [apptsResp, servicesResp] = await Promise.all([
        storeService.getStoreAppointments(id).catch(() => null),
        serviceService.getStoreServices(id).catch(() => null),
      ]);
      setAppointments(Array.isArray(apptsResp?.data?.resultado) ? apptsResp.data.resultado : []);
      setServices(Array.isArray(servicesResp?.data?.resultado) ? servicesResp.data.resultado : []);
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.mensaje || "No se pudo cargar el panel de la sucursal");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <TechLoader
        title="Iniciando Panel de Sucursal"
        subtitle="Sincronizando servicios y citas del taller..."
      />
    );
  }

  if (!hasStore) {
    return (
      <PageShell className="pb-4">
        <section className="p-12 text-center rounded-[32px] border jyp-card">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 bg-blue-500/10 text-blue-400">
            <Store size={32} />
          </div>
          <h1 className="text-2xl font-black mb-2" style={{ color: "var(--text-primary)" }}>
            Aún no tienes una sucursal registrada
          </h1>
          <p className="text-sm max-w-md mx-auto mb-6" style={{ color: "var(--text-secondary)" }}>
            Registra tu local para publicar los servicios técnicos que ofrece tu equipo y recibir citas de clientes.
          </p>
          <button
            onClick={() => navigate("/stores/create")}
            className="btn-primary px-7 py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider"
          >
            Registrar mi sucursal
          </button>
        </section>
      </PageShell>
    );
  }

  const pending = appointments.filter((a) => a.status === "pending");
  const completed = appointments.filter((a) => a.status === "completed");

  return (
    <PageShell gap="loose">
      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="jyp-hero-card">
        <div className="jyp-hero-glow-1" />
        <div className="jyp-hero-glow-2" />

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="jyp-eyebrow">
                <Store size={13} className="text-cyan-400" />
                <span>Gestión de Sucursal & Taller</span>
              </span>
              <span className="jyp-badge-success">
                <CheckCircle size={13} />
                <span>Punto de Servicio Oficial</span>
              </span>
            </div>

            <h1 className="jyp-hero-title">
              Sucursal <span className="jyp-gradient-text">{store?.name || user.branchName || "Principal JyP"}</span>
            </h1>

            <p className="jyp-hero-desc">
              Administra los servicios técnicos que ofrece tu local y revisa las citas de tus clientes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/store/${branchId}`)}
              className="jyp-btn-cyan"
            >
              <User size={16} />
              <span>Ver perfil público</span>
            </button>
            <a
              href="https://jypsac.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="jyp-btn-ghost"
            >
              <ExternalLink size={16} />
              <span>Tienda oficial JyP</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── STATS ────────────────────────────────────────────── */}
      <section className="jyp-stats-grid">
        <div className="jyp-stat-card">
          <div className="jyp-stat-icon" style={{ background: "rgba(37, 99, 235, 0.14)", color: "#60a5fa", border: "1px solid rgba(37, 99, 235, 0.28)" }}>
            <Wrench size={22} />
          </div>
          <div className="jyp-stat-body">
            <span className="jyp-stat-label">Servicios</span>
            <span className="jyp-stat-value">{services.length}</span>
            <span className="jyp-stat-sublabel">Publicados en tu local</span>
          </div>
        </div>

        <div className="jyp-stat-card">
          <div className="jyp-stat-icon" style={{ background: "rgba(245, 158, 11, 0.14)", color: "#FBBF24", border: "1px solid rgba(245, 158, 11, 0.28)" }}>
            <Clock size={22} />
          </div>
          <div className="jyp-stat-body">
            <span className="jyp-stat-label">Citas Pendientes</span>
            <span className="jyp-stat-value">{pending.length}</span>
            <span className="jyp-stat-sublabel">Por confirmar o atender</span>
          </div>
        </div>

        <div className="jyp-stat-card">
          <div className="jyp-stat-icon" style={{ background: "rgba(16, 185, 129, 0.14)", color: "#34d399", border: "1px solid rgba(16, 185, 129, 0.28)" }}>
            <CalendarCheck size={22} />
          </div>
          <div className="jyp-stat-body">
            <span className="jyp-stat-label">Servicios Completados</span>
            <span className="jyp-stat-value">{completed.length}</span>
            <span className="jyp-stat-sublabel">Historial del taller</span>
          </div>
        </div>

        <div className="jyp-stat-card">
          <div className="jyp-stat-icon" style={{ background: "rgba(168, 85, 247, 0.14)", color: "#c084fc", border: "1px solid rgba(168, 85, 247, 0.28)" }}>
            <Sparkles size={22} />
          </div>
          <div className="jyp-stat-body">
            <span className="jyp-stat-label">Calificación</span>
            <span className="jyp-stat-value">{Number(store?.rating || 0).toFixed(1)} ★</span>
            <span className="jyp-stat-sublabel">{store?.reviews_count || 0} reseñas</span>
          </div>
        </div>
      </section>

      {/* ── SERVICIOS + CITAS ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <ServicesModule
            ownerType="store"
            ownerId={branchId}
            title="Servicios de la sucursal"
            subtitle="Estos servicios son los que verán los clientes en el buscador y en el mapa."
          />
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              Citas del Local
            </h2>
            <button
              className="text-xs font-bold hover:underline"
              style={{ color: "var(--primary)" }}
              onClick={() => navigate("/appointments")}
            >
              Ver todas
            </button>
          </div>

          <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
            {appointments.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-dashed" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
                <CalendarCheck className="mx-auto mb-3" size={36} style={{ color: "var(--text-dim)" }} />
                <p className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                  Aún no hay citas registradas.
                </p>
              </div>
            ) : (
              appointments.slice(0, 10).map((appt) => {
                const st = getAppointmentStatus(appt.status);
                return (
                  <motion.button
                    key={appt.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => navigate(`/appointments/${appt.id}`)}
                    className="w-full text-left p-4 rounded-2xl border space-y-2 transition-all hover:border-[var(--primary)]/50"
                    style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold truncate" style={{ color: "var(--text-primary)" }}>
                        {appt.description || "Servicio técnico"}
                      </p>
                      <span className={`${st.badgeClass} rounded-full px-2 py-0.5 text-[10px]`}>{st.label}</span>
                    </div>
                    <p className="text-[11px] truncate" style={{ color: "var(--text-secondary)" }}>
                      {[appt.client_names, appt.client_surnames].filter(Boolean).join(" ").trim() || "Cliente"} ·{" "}
                      {appt.scheduled_date} {String(appt.scheduled_time || "").slice(0, 5)}
                    </p>
                  </motion.button>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate("/chat")}
            className="jyp-btn-ghost w-full justify-center"
          >
            <MessageSquare size={15} />
            <span>Centro de mensajes</span>
            <ArrowUpRight size={14} />
          </button>
        </section>
      </div>
    </PageShell>
  );
};

export default StoreDashboard;
