-- ============================================================
-- URGENCE237 — Smart Emergency Response & Ambulance Dispatch
-- Database Schema (MySQL / XAMPP)
-- ============================================================

CREATE DATABASE IF NOT EXISTS urgence237;
USE urgence237;

-- ===== USERS =====
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    phone VARCHAR(30) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('citizen', 'dispatcher', 'driver', 'hospital_staff', 'admin') DEFAULT 'citizen',
    district VARCHAR(80),
    id_document_url VARCHAR(255),
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- ===== HOSPITALS =====
CREATE TABLE hospitals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    address VARCHAR(255),
    district VARCHAR(80),
    city VARCHAR(80) DEFAULT 'Yaoundé',
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    phone VARCHAR(30),
    email VARCHAR(120),
    total_beds INT DEFAULT 0,
    available_beds INT DEFAULT 0,
    er_status ENUM('open', 'busy', 'full', 'closed') DEFAULT 'open',
    specialties TEXT COMMENT 'JSON array of specialties',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===== AMBULANCES =====
CREATE TABLE ambulances (
    id VARCHAR(20) PRIMARY KEY COMMENT 'e.g. AMB-01',
    registration_plate VARCHAR(20) UNIQUE NOT NULL,
    driver_id INT,
    hospital_id INT,
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    status ENUM('available', 'dispatched', 'maintenance', 'offline') DEFAULT 'available',
    last_location_update TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE SET NULL,
    INDEX idx_status (status)
);

-- ===== EMERGENCIES =====
CREATE TABLE emergencies (
    id VARCHAR(20) PRIMARY KEY COMMENT 'e.g. EM-001',
    type VARCHAR(80) NOT NULL COMMENT 'Road Accident, Cardiac Arrest, etc.',
    location_name VARCHAR(200) NOT NULL,
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    severity ENUM('critical', 'high', 'medium', 'low') NOT NULL,
    description TEXT,
    victim_count INT DEFAULT 1,
    victim_age_approx VARCHAR(30),
    reporter_name VARCHAR(120) NOT NULL,
    reporter_phone VARCHAR(30) NOT NULL,
    reporter_user_id INT COMMENT 'NULL if reported anonymously',
    assigned_ambulance_id VARCHAR(20),
    assigned_hospital_id INT,
    preferred_hospital_id INT,
    status ENUM('pending', 'dispatched', 'on_scene', 'transporting', 'resolved', 'cancelled') DEFAULT 'pending',
    dispatch_time TIMESTAMP NULL COMMENT 'When ambulance was assigned',
    arrival_time TIMESTAMP NULL COMMENT 'When ambulance arrived at scene',
    hospital_arrival_time TIMESTAMP NULL,
    resolved_at TIMESTAMP NULL,
    dispatcher_id INT COMMENT 'User who handled dispatch',
    notes TEXT,
    reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_ambulance_id) REFERENCES ambulances(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_hospital_id) REFERENCES hospitals(id) ON DELETE SET NULL,
    FOREIGN KEY (dispatcher_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_severity (severity),
    INDEX idx_reported_at (reported_at)
);

-- ===== DISPATCH LOG =====
CREATE TABLE dispatch_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emergency_id VARCHAR(20) NOT NULL,
    ambulance_id VARCHAR(20),
    action ENUM('assigned', 'departed', 'arrived_scene', 'patient_loaded', 'arrived_hospital', 'cleared') NOT NULL,
    performed_by INT COMMENT 'User/dispatcher who took action',
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_id) REFERENCES emergencies(id),
    FOREIGN KEY (ambulance_id) REFERENCES ambulances(id) ON DELETE SET NULL,
    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_emergency (emergency_id)
);

-- ===== NOTIFICATIONS =====
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    type VARCHAR(50) NOT NULL COMMENT 'new_emergency, dispatch_confirmed, resolved, alert, etc.',
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    related_id VARCHAR(20) COMMENT 'Related emergency ID or ambulance ID',
    is_read BOOLEAN DEFAULT FALSE,
    delivery_method ENUM('in_app', 'sms', 'email') DEFAULT 'in_app',
    delivered BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_unread (user_id, is_read)
);

-- ===== RESPONSE TIME ANALYTICS =====
CREATE TABLE response_time_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emergency_id VARCHAR(20) NOT NULL UNIQUE,
    severity ENUM('critical', 'high', 'medium', 'low'),
    district VARCHAR(80),
    time_to_dispatch_minutes DECIMAL(6, 2) COMMENT 'reported_at to dispatch_time',
    time_to_arrive_minutes DECIMAL(6, 2) COMMENT 'dispatch_time to arrival_time',
    total_response_minutes DECIMAL(6, 2) COMMENT 'reported_at to arrival_time',
    transport_minutes DECIMAL(6, 2) COMMENT 'arrival_time to hospital_arrival_time',
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emergency_id) REFERENCES emergencies(id),
    INDEX idx_severity (severity),
    INDEX idx_district (district)
);

-- ===== HOTSPOT ANALYSIS =====
CREATE TABLE hotspot_zones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    zone_name VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    radius_meters INT DEFAULT 500,
    incident_count INT DEFAULT 0,
    risk_level ENUM('critical', 'high', 'medium', 'low') DEFAULT 'low',
    primary_emergency_type VARCHAR(80),
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_risk (risk_level)
);

-- ===== SAMPLE DATA =====

INSERT INTO hospitals (name, address, district, latitude, longitude, phone, total_beds, available_beds, er_status) VALUES
('CHU Yaoundé', 'Rue Ateba Ombala, Yaoundé', 'Centre', 3.8680, 11.5080, '+237 222 234 100', 40, 12, 'open'),
('Hôpital Central de Yaoundé', 'Avenue de l\'Hôpital, Centre', 'Centre', 3.8620, 11.5170, '+237 222 234 400', 30, 3, 'busy'),
('Clinique La Croisade', 'Quartier Bastos, Yaoundé', 'Bastos', 3.8590, 11.4950, '+237 222 213 500', 15, 8, 'open'),
('Hôpital Général de Yaoundé', 'Rue Joseph Essono Balla', 'Mvolyé', 3.8730, 11.5290, '+237 222 234 200', 50, 20, 'open'),
('Polyclinique Bastos', 'Rue 1.786 Bastos', 'Bastos', 3.8760, 11.4920, '+237 222 203 450', 10, 1, 'full');

INSERT INTO users (name, email, phone, password_hash, role, district, is_verified) VALUES
('Admin System', 'admin@urgence237.cm', '+237 677 000 000', '$2b$10$placeholder_hash', 'admin', 'Centre', TRUE),
('Dispatcher Mbarga', 'dispatch1@urgence237.cm', '+237 677 000 001', '$2b$10$placeholder_hash', 'dispatcher', 'Centre', TRUE),
('Demo Citizen', 'citizen@demo.cm', '+237 699 000 003', '$2b$10$placeholder_hash', 'citizen', 'Yaoundé I', TRUE);

-- ===== VIEWS FOR ANALYTICS =====

CREATE VIEW v_emergency_summary AS
SELECT 
    e.id,
    e.type,
    e.location_name,
    e.severity,
    e.status,
    e.victim_count,
    e.reported_at,
    r.total_response_minutes,
    a.id AS ambulance_id,
    h.name AS hospital_name
FROM emergencies e
LEFT JOIN response_time_records r ON e.id = r.emergency_id
LEFT JOIN ambulances a ON e.assigned_ambulance_id = a.id
LEFT JOIN hospitals h ON e.assigned_hospital_id = h.id;

CREATE VIEW v_daily_stats AS
SELECT 
    DATE(reported_at) AS date,
    COUNT(*) AS total,
    SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) AS critical_count,
    SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved_count,
    AVG(TIMESTAMPDIFF(MINUTE, reported_at, 
        CASE WHEN status = 'resolved' THEN resolved_at ELSE NULL END)) AS avg_resolution_minutes
FROM emergencies
GROUP BY DATE(reported_at)
ORDER BY date DESC;

-- ===== STORED PROCEDURE: Auto-dispatch =====

DELIMITER //

CREATE PROCEDURE sp_auto_dispatch(IN emergency_id VARCHAR(20))
BEGIN
    DECLARE v_lat DECIMAL(10,7);
    DECLARE v_lng DECIMAL(10,7);
    DECLARE v_amb_id VARCHAR(20);
    
    -- Get emergency location
    SELECT latitude, longitude INTO v_lat, v_lng 
    FROM emergencies WHERE id = emergency_id;
    
    -- Find nearest available ambulance (simple: just get first available)
    -- In production: use Haversine formula to find nearest by GPS
    SELECT id INTO v_amb_id 
    FROM ambulances 
    WHERE status = 'available' 
    ORDER BY RAND() -- Replace with distance calculation
    LIMIT 1;
    
    IF v_amb_id IS NOT NULL THEN
        -- Assign ambulance
        UPDATE emergencies 
        SET assigned_ambulance_id = v_amb_id, 
            status = 'dispatched',
            dispatch_time = NOW()
        WHERE id = emergency_id;
        
        -- Mark ambulance as dispatched
        UPDATE ambulances SET status = 'dispatched' WHERE id = v_amb_id;
        
        -- Log the dispatch
        INSERT INTO dispatch_log (emergency_id, ambulance_id, action, notes)
        VALUES (emergency_id, v_amb_id, 'assigned', 'Auto-dispatched by system');
        
        SELECT v_amb_id AS assigned_ambulance, 'success' AS result;
    ELSE
        SELECT NULL AS assigned_ambulance, 'no_ambulance_available' AS result;
    END IF;
END //

DELIMITER ;
