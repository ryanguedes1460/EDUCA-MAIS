-- Já está em esquema.sql. Este arquivo é só para o banco que já existia antes de 01/01/2027.
ALTER TABLE arquivos ADD COLUMN pedacos INTEGER NOT NULL DEFAULT 0;
