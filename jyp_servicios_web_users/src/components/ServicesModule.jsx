import React, { useEffect, useMemo, useState } from "react";
import { Wrench, Plus, X, Search, Tag, Loader2, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { serviceService } from "../services/api";

/**
 * Módulo reutilizable para que una sucursal o un técnico administre los
 * servicios que ofrece. Permite elegir del catálogo general o crear uno
 * personalizado si no existe.
 */
const ServicesModule = ({ ownerType = "store", ownerId, title, subtitle }) => {
  const isStore = ownerType === "store";
  const [catalog, setCatalog] = useState([]);
  const [assigned, setAssigned] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [newService, setNewService] = useState({ name: "", category: "", description: "" });

  const load = async () => {
    if (!ownerId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [catalogResp, assignedResp] = await Promise.all([
        serviceService.getCatalog().catch(() => null),
        isStore
          ? serviceService.getStoreServices(ownerId).catch(() => null)
          : serviceService.getTechnicianServices(ownerId).catch(() => null),
      ]);
      setCatalog(Array.isArray(catalogResp?.data?.resultado) ? catalogResp.data.resultado : []);
      setAssigned(Array.isArray(assignedResp?.data?.resultado) ? assignedResp.data.resultado : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [ownerId, ownerType]);

  const assignedIds = useMemo(() => new Set(assigned.map((s) => Number(s.id))), [assigned]);

  const available = useMemo(() => {
    const term = search.trim().toLowerCase();
    return catalog.filter(
      (s) =>
        !assignedIds.has(Number(s.id)) &&
        (!term ||
          (s.name || "").toLowerCase().includes(term) ||
          (s.category || "").toLowerCase().includes(term))
    );
  }, [catalog, assignedIds, search]);

  const grouped = useMemo(() => {
    const map = new Map();
    available.forEach((s) => {
      const key = s.category || "Otros";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [available]);

  const addExisting = async () => {
    if (!selectedId) {
      toast.error("Selecciona un servicio del catálogo.");
      return;
    }
    setSaving(true);
    try {
      const resp = isStore
        ? await serviceService.addStoreService(ownerId, { service_id: Number(selectedId) })
        : await serviceService.addTechnicianService(ownerId, { service_id: Number(selectedId) });
      if (resp.data?.exito) {
        setAssigned(Array.isArray(resp.data.resultado) ? resp.data.resultado : assigned);
        setSelectedId("");
        toast.success("Servicio agregado.");
      }
    } catch (err) {
      toast.error(err.response?.data?.mensaje || "No se pudo agregar el servicio.");
    } finally {
      setSaving(false);
    }
  };

  const addNew = async () => {
    if (!newService.name.trim()) {
      toast.error("Escribe el nombre del servicio.");
      return;
    }
    setSaving(true);
    try {
      const resp = isStore
        ? await serviceService.addStoreService(ownerId, newService)
        : await serviceService.addTechnicianService(ownerId, newService);
      if (resp.data?.exito) {
        setAssigned(Array.isArray(resp.data.resultado) ? resp.data.resultado : assigned);
        setNewService({ name: "", category: "", description: "" });
        setShowNew(false);
        toast.success("Servicio personalizado creado y asignado.");
      }
    } catch (err) {
      toast.error(err.response?.data?.mensaje || "No se pudo crear el servicio.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (serviceId) => {
    if (!window.confirm("¿Retirar este servicio de tu lista?")) return;
    try {
      if (isStore) await serviceService.removeStoreService(ownerId, serviceId);
      else await serviceService.removeTechnicianService(ownerId, serviceId);
      setAssigned((prev) => prev.filter((s) => Number(s.id) !== Number(serviceId)));
      toast.success("Servicio retirado.");
    } catch (err) {
      toast.error(err.response?.data?.mensaje || "No se pudo retirar el servicio.");
    }
  };

  if (!ownerId) return null;

  return (
    <section className="jyp-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black tracking-tight flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
            <Wrench size={18} className="text-[var(--primary)]" />
            <span>{title || "Servicios que ofreces"}</span>
          </h2>
          <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
            {subtitle || "Elige servicios del catálogo o crea uno nuevo. Los clientes verán esta lista al buscarte."}
          </p>
        </div>
        <span className="jyp-badge-success self-start sm:self-auto">
          <CheckCircle2 size={13} />
          <span>{assigned.length} activos</span>
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8 text-xs font-bold" style={{ color: "var(--text-secondary)" }}>
          <Loader2 size={18} className="animate-spin mr-2" /> Cargando servicios...
        </div>
      ) : (
        <>
          {/* Servicios asignados */}
          <div className="flex flex-wrap gap-2">
            {assigned.length === 0 ? (
              <p className="text-xs py-2" style={{ color: "var(--text-dim)" }}>
                Aún no has agregado servicios.
              </p>
            ) : (
              assigned.map((service) => (
                <span
                  key={service.id}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-input)] px-3 py-1.5 text-[11px] font-bold"
                  style={{ color: "var(--text-body)" }}
                >
                  <Tag size={12} className="text-[var(--primary)]" />
                  {service.name}
                  <button
                    type="button"
                    onClick={() => remove(service.id)}
                    className="rounded-full p-0.5 hover:bg-rose-500/15 hover:text-rose-400"
                    title="Retirar servicio"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))
            )}
          </div>

          {/* Agregar del catálogo */}
          <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-dim)" }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar servicio en el catálogo..."
                className="jyp-form-input w-full rounded-xl py-2.5 pl-9 pr-3 text-xs outline-none border"
              />
            </div>

            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="jyp-form-input rounded-xl py-2.5 px-3 text-xs outline-none border lg:min-w-[260px]"
            >
              <option value="">Seleccionar servicio...</option>
              {grouped.map(([category, items]) => (
                <optgroup key={category} label={category}>
                  {items.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <button
              type="button"
              onClick={addExisting}
              disabled={saving || !selectedId}
              className="jyp-btn-primary rounded-xl px-4 py-2.5 text-xs disabled:opacity-50"
            >
              <Plus size={14} /> Agregar
            </button>
          </div>

          {/* Crear servicio personalizado */}
          <div className="pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            {!showNew ? (
              <button
                type="button"
                onClick={() => setShowNew(true)}
                className="text-xs font-bold text-[var(--primary)] hover:underline"
              >
                + Mi servicio no está en la lista
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                  Crear servicio personalizado
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newService.name}
                    onChange={(e) => setNewService((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Nombre del servicio *"
                    className="jyp-form-input rounded-xl py-2.5 px-3 text-xs outline-none border"
                  />
                  <input
                    type="text"
                    value={newService.category}
                    onChange={(e) => setNewService((p) => ({ ...p, category: e.target.value }))}
                    placeholder="Categoría (ej. Redes)"
                    className="jyp-form-input rounded-xl py-2.5 px-3 text-xs outline-none border"
                  />
                  <textarea
                    rows={2}
                    value={newService.description}
                    onChange={(e) => setNewService((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Descripción breve"
                    className="jyp-form-input sm:col-span-2 rounded-xl py-2.5 px-3 text-xs outline-none border resize-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={addNew}
                    disabled={saving}
                    className="jyp-btn-primary rounded-xl px-4 py-2.5 text-xs disabled:opacity-50"
                  >
                    {saving ? "Guardando..." : "Crear y agregar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNew(false)}
                    className="jyp-btn-ghost rounded-xl px-4 py-2.5 text-xs"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default ServicesModule;
