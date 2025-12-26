-- P3.A4: Track WhatsApp click entrypoints (public) with UPSERT + dedupe

CREATE TABLE IF NOT EXISTS whatsapp_click (
  id SERIAL PRIMARY KEY,
  sales_id TEXT NOT NULL,
  car_id TEXT,
  entrypoint TEXT NOT NULL,
  page_path TEXT,
  referrer TEXT,
  user_agent TEXT,
  session_id TEXT NOT NULL,
  click_count INTEGER NOT NULL DEFAULT 1,
  first_clicked_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_clicked_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS whatsapp_click_dedupe_key
  ON whatsapp_click(sales_id, car_id, entrypoint, session_id);

CREATE INDEX IF NOT EXISTS whatsapp_click_sales_id_last_clicked_at_idx
  ON whatsapp_click(sales_id, last_clicked_at);
