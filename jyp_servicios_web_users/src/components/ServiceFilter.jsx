import React, { useEffect, useMemo, useState } from "react";
import { Wrench } from "lucide-react";
import { serviceService } from "../services/api";

/**
 * Selector de servicios para que el cliente filtre técnicos y sucursales
 * por el servicio que necesita.
 */
const ServiceFilter = ({ value, onChange, className = "", label }) => {
  const [services, setServices] = useState([]);

  useEffect(() => {
    let cancelled = false;
    serviceService
      .getCatalog()
      .then((res) => {
        if (!cancelled) {
          setServices(Array.isArray(res.data?.resultado) ? res.data.resultado : []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = useMemo(() => {
    const map = new Map();
    services.forEach((s) => {
      const key = s.category || "Otros";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [services]);

  return (
    <div className={`relative ${className}`}>
      <Wrench
        size={15}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--primary)]"
      />
      <select
        aria-label={label || "Filtrar por servicio"}
        value={value || ""}
        onChange={(e) => onChange?.(e.target.value)}
        className="jyp-form-input w-full appearance-none rounded-2xl py-3 pl-10 pr-4 text-xs font-bold outline-none border cursor-pointer"
      >
        <option value="">{label || "Todos los servicios"}</option>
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
    </div>
  );
};

export default ServiceFilter;
