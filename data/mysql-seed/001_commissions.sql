CREATE TABLE IF NOT EXISTS commission_records (
  commission_id VARCHAR(32) PRIMARY KEY,
  policy_number VARCHAR(32) NOT NULL,
  agent_id VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  expected_payment_date DATE NULL,
  paid_date DATE NULL,
  hold_reason VARCHAR(255) NULL,
  source_system VARCHAR(32) NOT NULL DEFAULT 'MySQL',
  INDEX idx_policy_number (policy_number),
  INDEX idx_agent_id (agent_id)
);

INSERT INTO commission_records
  (commission_id, policy_number, agent_id, status, amount, currency, expected_payment_date, paid_date, hold_reason, source_system)
VALUES
  ('COM3001', 'NB1001', 'A100', 'Pending', 842.50, 'USD', '2026-06-20', NULL, 'Policy still in underwriting review', 'MySQL'),
  ('COM3002', 'NB1002', 'A100', 'Approved', 1240.00, 'USD', '2026-06-10', NULL, NULL, 'MySQL'),
  ('COM3003', 'IF2001', 'A100', 'Paid', 155.40, 'USD', NULL, '2026-05-31', NULL, 'MySQL'),
  ('COM3004', 'NB1004', 'A300', 'Held', 0.00, 'USD', NULL, NULL, 'Application declined', 'MySQL'),
  ('COM3005', 'IF2005', 'A100', 'Pending', 211.25, 'USD', '2026-06-14', NULL, NULL, 'MySQL')
ON DUPLICATE KEY UPDATE
  policy_number = VALUES(policy_number),
  agent_id = VALUES(agent_id),
  status = VALUES(status),
  amount = VALUES(amount),
  currency = VALUES(currency),
  expected_payment_date = VALUES(expected_payment_date),
  paid_date = VALUES(paid_date),
  hold_reason = VALUES(hold_reason),
  source_system = VALUES(source_system);
