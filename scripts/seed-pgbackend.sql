-- Seed data for bill pay demo (run against secureid_db)
INSERT INTO api_clients (access_id, secret_key, client_name, active, allowed_ip_addresses, created_at, updated_at)
VALUES (
  'SECUREID_WEB_PORTAL_01',
  'b7c4c6e9-4f3b-4c0a-9c52-2f8c1a9b7e21',
  'Bill Pay Demo Client',
  true,
  NULL,
  NOW(),
  NOW()
)
ON CONFLICT (access_id) DO UPDATE SET
  secret_key = EXCLUDED.secret_key,
  active = true,
  allowed_ip_addresses = NULL,
  updated_at = NOW();

INSERT INTO provider_configurations (provider_name, provider_type, enabled, base_url, api_key, secret_key, created_at, updated_at)
VALUES (
  'cybersource',
  'PAYMENT_GATEWAY',
  true,
  'https://apitest.cybersource.com',
  '39a204ef-dcb9-498b-8389-bbea01c980df',
  'xB3oMGVf7yKDEBvVO+h9h4FoyQfBzCisXKnu+It3bMk=',
  NOW(),
  NOW()
)
ON CONFLICT (provider_name, provider_type) DO NOTHING;
