CREATE DATABASE IF NOT EXISTS destak_lanches
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE destak_lanches;

CREATE TABLE IF NOT EXISTS app_config (
  config_key VARCHAR(60) PRIMARY KEY,
  config_value TEXT NOT NULL
);

INSERT INTO app_config (config_key, config_value)
VALUES ('admin_pass', '1234')
ON DUPLICATE KEY UPDATE config_value = config_value;

CREATE TABLE IF NOT EXISTS checklist_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO checklist_items (question, sort_order)
SELECT * FROM (
  SELECT 'Lixos trocados' AS q, 1 AS ord UNION ALL
  SELECT 'Sistemas devidamente abertos (iFood, Ecletica, WhatsApp, Promokit)', 2 UNION ALL
  SELECT 'Molhos devidamente abastecidos', 3 UNION ALL
  SELECT 'Mesas limpas, numeradas e organizadas devidamente em seus lugares', 4 UNION ALL
  SELECT 'Luzes acesas', 5 UNION ALL
  SELECT 'Chão limpo', 6 UNION ALL
  SELECT 'Geladeira abastecida', 7 UNION ALL
  SELECT 'Limão e laranja cortados', 8 UNION ALL
  SELECT 'Garfos, facas e colheres devidamente embrulhados', 9
) AS initial_data
WHERE NOT EXISTS (SELECT 1 FROM checklist_items);

CREATE TABLE IF NOT EXISTS live_state (
  state_key VARCHAR(60) PRIMARY KEY,
  payload JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO live_state (state_key, payload)
VALUES
  ('schedule', JSON_OBJECT('weekStart', '', 'weekEnd', '', 'willClose', NULL, 'closedDays', JSON_ARRAY(), 'employees', JSON_ARRAY(), 'finalized', FALSE)),
  ('operations', JSON_OBJECT('answers', JSON_OBJECT(), 'notes', JSON_OBJECT(), 'stock', JSON_OBJECT(), 'validity', JSON_ARRAY(), 'requisitions', JSON_ARRAY()))
ON DUPLICATE KEY UPDATE state_key = state_key;

CREATE TABLE IF NOT EXISTS reports_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  report_type VARCHAR(30) NOT NULL,
  responsible_name VARCHAR(120) NOT NULL,
  summary_title VARCHAR(255) NOT NULL,
  report_text LONGTEXT NOT NULL,
  payload JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reports_type_date (report_type, created_at)
);