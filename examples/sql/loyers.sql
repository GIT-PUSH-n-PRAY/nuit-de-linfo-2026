-- GreenSkill demo (SQL): the rent database and the queries of the monthly statement.
-- Run /greenskill-analyser examples/sql to see GS-SQL-01..04 flagged.

CREATE TABLE immeubles (
  id        INTEGER PRIMARY KEY,
  adresse   TEXT NOT NULL
);

CREATE TABLE locataires (
  id           INTEGER PRIMARY KEY,
  immeuble_id  INTEGER NOT NULL REFERENCES immeubles(id),
  nom          TEXT NOT NULL,
  email        TEXT,
  lot          TEXT NOT NULL,
  loyer        NUMERIC(10, 2) NOT NULL,
  entree_le    DATE NOT NULL
);

CREATE TABLE paiements (
  id            INTEGER PRIMARY KEY,
  locataire_id  INTEGER NOT NULL REFERENCES locataires(id),
  montant       NUMERIC(10, 2) NOT NULL,
  paye_le       DATE NOT NULL
);

-- Statement of a building: every column of every tenant, then their payments
SELECT * FROM locataires WHERE immeuble_id = 12;

SELECT l.nom, SUM(p.montant) AS paye
FROM locataires l
JOIN paiements p ON p.locataire_id = l.id
WHERE p.paye_le >= DATE '2026-11-01'
GROUP BY l.nom;

-- Search box: "contains", case-insensitive
SELECT id, nom FROM locataires WHERE LOWER(nom) LIKE '%dupont%';

-- Tenants who moved in during 2025
SELECT id, nom FROM locataires WHERE YEAR(entree_le) = 2025;

-- A random tenant for the satisfaction survey
SELECT id, email FROM locataires ORDER BY RAND() LIMIT 1;
