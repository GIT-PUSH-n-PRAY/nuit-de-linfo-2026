-- The same schema and queries after GreenSkill. Each index costs a little on every write:
-- add one only for a filter or join that runs often (here: every monthly statement).

CREATE TABLE immeubles (
  id        INTEGER PRIMARY KEY,
  adresse   TEXT NOT NULL
);

CREATE TABLE locataires (
  id           INTEGER PRIMARY KEY,
  immeuble_id  INTEGER NOT NULL REFERENCES immeubles(id),
  nom          TEXT NOT NULL,
  nom_normalise TEXT NOT NULL,          -- lower(nom), filled on write
  email        TEXT,
  lot          TEXT NOT NULL,
  loyer        NUMERIC(10, 2) NOT NULL,
  entree_le    DATE NOT NULL
);
CREATE INDEX locataires_immeuble ON locataires (immeuble_id);
CREATE INDEX locataires_nom ON locataires (nom_normalise);
CREATE INDEX locataires_entree ON locataires (entree_le);

CREATE TABLE paiements (
  id            INTEGER PRIMARY KEY,
  locataire_id  INTEGER NOT NULL REFERENCES locataires(id),
  montant       NUMERIC(10, 2) NOT NULL,
  paye_le       DATE NOT NULL
);
CREATE INDEX paiements_paye_le ON paiements (paye_le, locataire_id);
CREATE INDEX paiements_locataire ON paiements (locataire_id);

-- Only the columns the statement prints
SELECT id, nom, lot, loyer FROM locataires WHERE immeuble_id = 12;

SELECT l.nom, SUM(p.montant) AS paye
FROM locataires l
JOIN paiements p ON p.locataire_id = l.id
WHERE p.paye_le >= DATE '2026-11-01'
GROUP BY l.nom;

-- "Starts with" on a normalised column can use the index
SELECT id, nom FROM locataires WHERE nom_normalise >= 'dupont' AND nom_normalise < 'duponu';

-- A range on the raw column instead of a function of it
SELECT id, nom FROM locataires WHERE entree_le >= DATE '2025-01-01' AND entree_le < DATE '2026-01-01';

-- A random tenant without sorting the table: pick a random offset
SELECT id, email FROM locataires
WHERE id >= (SELECT MIN(id) + FLOOR(RANDOM() * (MAX(id) - MIN(id) + 1)) FROM locataires)
ORDER BY id LIMIT 1;
