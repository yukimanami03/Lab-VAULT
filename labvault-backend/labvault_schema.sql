/* ==========================================================
   LabVault - Computer Lab Equipment Borrowing System
   WMSU - ESU Pagadian, College of Computing Studies
   Database schema (MySQL 8 / MariaDB 10.x, InnoDB, utf8mb4)
   WARNING: running this script drops and recreates all
   LabVault tables, so existing data will be erased.
   ========================================================== */

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS labvault
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE labvault;

SET FOREIGN_KEY_CHECKS = 0;
DROP VIEW  IF EXISTS equipment_availability, overdue_request, active_block, transaction_report;
DROP TABLE IF EXISTS audit_log, waitlist, borrow_request, request_status, equipment_spec,
                     equipment, equipment_condition, location, category, student_block,
                     student_account, admin_account, program, department;
SET FOREIGN_KEY_CHECKS = 1;

/* ---------- ACCOUNTS ---------- */
CREATE TABLE department (
    department_id   INT AUTO_INCREMENT PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE program (
    program_id    INT AUTO_INCREMENT PRIMARY KEY,
    program_code  VARCHAR(20)  NOT NULL UNIQUE,
    program_name  VARCHAR(120) NOT NULL,
    department_id INT NOT NULL,
    FOREIGN KEY (department_id) REFERENCES department(department_id)
);

CREATE TABLE student_account (
    student_id    VARCHAR(20)  PRIMARY KEY,
    program_id    INT          NOT NULL,
    year_level    TINYINT      NOT NULL,
    section       VARCHAR(5)   NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    agreed_terms  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at    DATETIME     NULL,
    FOREIGN KEY (program_id) REFERENCES program(program_id),
    CHECK (year_level BETWEEN 1 AND 5)
);

CREATE TABLE admin_account (
    admin_id       INT AUTO_INCREMENT PRIMARY KEY,
    username       VARCHAR(50)  NOT NULL UNIQUE,
    full_name      VARCHAR(100) NOT NULL,
    position_title VARCHAR(80)  NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE student_block (
    block_id     INT AUTO_INCREMENT PRIMARY KEY,
    student_id   VARCHAR(20)  NOT NULL,
    reason       VARCHAR(255) NOT NULL,
    blocked_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    blocked_by   INT NULL,
    unblocked_at DATETIME NULL,
    unblocked_by INT NULL,
    FOREIGN KEY (student_id)   REFERENCES student_account(student_id),
    FOREIGN KEY (blocked_by)   REFERENCES admin_account(admin_id),
    FOREIGN KEY (unblocked_by) REFERENCES admin_account(admin_id),
    CHECK (unblocked_at IS NULL OR unblocked_at >= blocked_at),
    INDEX idx_block_student (student_id, unblocked_at)
);

/* ---------- EQUIPMENT ---------- */
CREATE TABLE category (
    category_id        INT AUTO_INCREMENT PRIMARY KEY,
    category_name      VARCHAR(50) NOT NULL UNIQUE,
    default_image_path VARCHAR(255) NULL
);

CREATE TABLE location (
    location_id   INT AUTO_INCREMENT PRIMARY KEY,
    location_name VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE equipment_condition (
    condition_id   TINYINT PRIMARY KEY,
    condition_name VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE equipment (
    equipment_id INT AUTO_INCREMENT PRIMARY KEY,
    asset_code   VARCHAR(20)  NOT NULL UNIQUE,
    name         VARCHAR(120) NOT NULL,
    category_id  INT NOT NULL,
    location_id  INT NOT NULL,
    condition_id TINYINT NOT NULL DEFAULT 1,
    total_units  INT NOT NULL,
    image_path   VARCHAR(255) NULL,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (category_id)  REFERENCES category(category_id),
    FOREIGN KEY (location_id)  REFERENCES location(location_id),
    FOREIGN KEY (condition_id) REFERENCES equipment_condition(condition_id),
    CHECK (total_units >= 0)
);

CREATE TABLE equipment_spec (
    spec_id      INT AUTO_INCREMENT PRIMARY KEY,
    equipment_id INT NOT NULL,
    spec_text    VARCHAR(120) NOT NULL,
    sort_order   TINYINT NOT NULL DEFAULT 0,
    FOREIGN KEY (equipment_id) REFERENCES equipment(equipment_id) ON DELETE CASCADE
);

/* ---------- REQUESTS ---------- */
CREATE TABLE request_status (
    status_id   TINYINT PRIMARY KEY,
    status_name VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE borrow_request (
    request_id            INT AUTO_INCREMENT PRIMARY KEY,
    student_id            VARCHAR(20)  NOT NULL,
    equipment_id          INT NOT NULL,
    quantity              INT NOT NULL DEFAULT 1,
    purpose               VARCHAR(255) NOT NULL,
    status_id             TINYINT NOT NULL DEFAULT 1,
    requested_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    borrow_date           DATE NOT NULL,
    due_date              DATE NOT NULL,
    reviewed_by           INT NULL,
    reviewed_at           DATETIME NULL,
    borrowed_at           DATETIME NULL,
    returned_at           DATETIME NULL,
    returned_condition_id TINYINT NULL,
    FOREIGN KEY (student_id)            REFERENCES student_account(student_id),
    FOREIGN KEY (equipment_id)          REFERENCES equipment(equipment_id),
    FOREIGN KEY (status_id)             REFERENCES request_status(status_id),
    FOREIGN KEY (reviewed_by)           REFERENCES admin_account(admin_id),
    FOREIGN KEY (returned_condition_id) REFERENCES equipment_condition(condition_id),
    CHECK (quantity > 0),
    CHECK (due_date >= borrow_date),
    CHECK (returned_at IS NULL OR borrowed_at IS NOT NULL),
    INDEX idx_req_student   (student_id, status_id),
    INDEX idx_req_equipment (equipment_id, status_id),
    INDEX idx_req_due       (status_id, due_date)
) AUTO_INCREMENT = 1001;

CREATE TABLE waitlist (
    waitlist_id  INT AUTO_INCREMENT PRIMARY KEY,
    student_id   VARCHAR(20) NOT NULL,
    equipment_id INT NOT NULL,
    joined_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notified_at  DATETIME NULL,
    UNIQUE (student_id, equipment_id),
    INDEX idx_wait_queue (equipment_id, joined_at),
    FOREIGN KEY (student_id)   REFERENCES student_account(student_id),
    FOREIGN KEY (equipment_id) REFERENCES equipment(equipment_id)
);

/* ---------- AUDIT ---------- */
CREATE TABLE audit_log (
    log_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id    INT NULL,
    action      VARCHAR(30) NOT NULL,
    entity_type VARCHAR(30) NOT NULL,
    entity_id   VARCHAR(30) NOT NULL,
    details     VARCHAR(255) NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admin_account(admin_id),
    INDEX idx_audit_entity (entity_type, entity_id),
    INDEX idx_audit_admin  (admin_id, created_at)
);

/* ---------- VIEWS (derived data, never stored) ---------- */
CREATE VIEW equipment_availability AS
SELECT e.equipment_id, e.asset_code, e.name, e.total_units,
       e.total_units - COALESCE(SUM(br.quantity), 0) AS available_units
FROM equipment e
LEFT JOIN borrow_request br
       ON br.equipment_id = e.equipment_id AND br.status_id IN (2, 3)
GROUP BY e.equipment_id, e.asset_code, e.name, e.total_units;

CREATE VIEW overdue_request AS
SELECT * FROM borrow_request
WHERE status_id = 3 AND due_date < CURDATE();

CREATE VIEW active_block AS
SELECT * FROM student_block WHERE unblocked_at IS NULL;

CREATE VIEW transaction_report AS
SELECT br.request_id, CONCAT('REQ-', br.request_id) AS ref_id,
       s.student_id, s.full_name, e.name AS equipment_name, br.quantity,
       br.borrow_date, br.due_date, rs.status_name,
       CASE WHEN br.status_id = 3 AND br.due_date < CURDATE()
            THEN 'Overdue' ELSE rs.status_name END AS display_status,
       ec.condition_name AS return_condition
FROM borrow_request br
JOIN student_account s   ON s.student_id   = br.student_id
JOIN equipment e         ON e.equipment_id = br.equipment_id
JOIN request_status rs   ON rs.status_id   = br.status_id
LEFT JOIN equipment_condition ec ON ec.condition_id = br.returned_condition_id;

/* ---------- SEED DATA ---------- */
INSERT INTO request_status VALUES
(1,'Pending'),(2,'Approved'),(3,'Borrowed'),(4,'Returned'),(5,'Rejected'),(6,'Cancelled');

INSERT INTO equipment_condition VALUES
(1,'Good'),(2,'Fair'),(3,'Damaged'),(4,'Under Repair');

INSERT INTO department (department_name) VALUES
('Computer Science'),('Education'),('Criminology'),('Social Work');

INSERT INTO program (program_code, program_name, department_id) VALUES
('BSCS',      'BS Computer Science',            1),
('BSIT',      'BS Information Technology',      1),
('BSCPE',     'BS Computer Engineering',        1),
('BSED-ELEM', 'BS Education - Elementary',      2),
('BSED-ENG',  'BS Education - English',         2),
('BSED-FIL',  'BS Education - Filipino',        2),
('BSED-MATH', 'BS Education - Mathematics',     2),
('BSCRIM',    'BS Criminology',                 3),
('BSSW',      'BS Social Work',                 4);

INSERT INTO category (category_name) VALUES
('Microcontrollers'),('Networking'),('Audio / Visual');

INSERT INTO location (location_name) VALUES
('Cabinet B2 · Embedded Bench'),('Net Rack 2 · Lab 204'),('Media Locker · Lab 201');

INSERT INTO equipment (asset_code, name, category_id, location_id, total_units) VALUES
('LAB-MCU-04','Arduino Uno R4 WiFi Kit',          1, 1, 12),
('LAB-NET-05','MikroTik hEX RB750Gr3 Router',     2, 2, 5),
('LAB-AV-01', 'Epson EB-FH52 Wireless Projector', 3, 3, 3);

INSERT INTO equipment_spec (equipment_id, spec_text, sort_order) VALUES
(1,'32-bit MCU',1),(1,'Breadboard',2),(1,'Sensor Pack',3),
(2,'5x Gigabit Ethernet',1),(2,'RouterOS',2),
(3,'4000 Lumens',1),(3,'Full HD 1080p',2),(3,'HDMI',3);

/* Admin and student rows are not seeded: password_hash must be generated
   by the backend (bcrypt / Argon2) when the first admin account is created. */
