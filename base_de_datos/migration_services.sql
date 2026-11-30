-- Migración: catálogo de servicios ofrecidos por sucursales y técnicos.
-- Ejecutar sobre una base de datos existente (no borra datos).
USE servicio_tecnico_db;

CREATE TABLE IF NOT EXISTS services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    category VARCHAR(100) DEFAULT NULL,
    is_general BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_service_name (name),
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS sucursal_services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sucursal_id INT NOT NULL,
    service_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_store_service (sucursal_id, service_id),
    FOREIGN KEY (sucursal_id) REFERENCES sucursales(id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS technician_services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    technician_id INT NOT NULL,
    service_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_technician_service (technician_id, service_id),
    FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
);

CREATE INDEX idx_services_category ON services(category);

INSERT IGNORE INTO services (name, description, category, is_general) VALUES
('Soporte de impresoras', 'Diagnóstico, mantenimiento y reparación de impresoras láser e inyección.', 'Impresoras', TRUE),
('Mantenimiento de computadoras', 'Mantenimiento preventivo y correctivo de PCs de escritorio.', 'Computadoras', TRUE),
('Cambio de piezas de computadoras', 'Reemplazo de fuente, RAM, disco, tarjeta madre y componentes.', 'Computadoras', TRUE),
('Formateo e instalación de software', 'Formateo, instalación de sistema operativo y programas esenciales.', 'Software', TRUE),
('Limpieza de computadoras', 'Limpieza interna, cambio de pasta térmica y optimización.', 'Computadoras', TRUE),
('Backups y recuperación de datos', 'Respaldo, migración y recuperación de información.', 'Software', TRUE),
('Mantenimiento de laptops', 'Mantenimiento preventivo y correctivo de laptops.', 'Laptops', TRUE),
('Cambio de piezas de laptops', 'Reemplazo de pantalla, teclado, batería, bisagras y placa.', 'Laptops', TRUE),
('Limpieza de laptops', 'Limpieza interna, pasta térmica y revisión de ventilación.', 'Laptops', TRUE),
('Soporte de redes', 'Configuración de routers, switches, WiFi y diagnóstico de red.', 'Redes', TRUE),
('Cableado estructurado', 'Instalación y certificación de cableado de red y eléctrico.', 'Redes', TRUE),
('Instalación de servidores', 'Montaje, configuración y puesta en marcha de servidores.', 'Servidores', TRUE),
('Instalación de programas', 'Instalación y configuración de aplicaciones y licencias.', 'Software', TRUE),
('Instalación de racks y soportes', 'Montaje de racks, organizadores y soportes de equipos.', 'Infraestructura', TRUE),
('Diagnóstico técnico general', 'Evaluación técnica del equipo antes de la reparación.', 'Diagnóstico', TRUE);
