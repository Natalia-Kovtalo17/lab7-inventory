CREATE TABLE IF NOT EXISTS items (
    id             SERIAL PRIMARY KEY,
    name           VARCHAR(255) NOT NULL CHECK (length(trim(name)) > 0),
    description    TEXT NOT NULL DEFAULT '',
    photo_filename VARCHAR(255),
    photo_mimetype VARCHAR(100),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);