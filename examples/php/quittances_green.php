<?php
// The same receipts after GreenSkill: 3 queries and 1 HTTP call whatever the number of tenants,
// a set lookup instead of a linear search, and count() evaluated once. Same HTML output.

const LOTS_EN_RETARD = ['B0-01', 'B0-07', 'B1-03', 'B1-11', 'B2-05', 'B2-09', 'B3-02', 'B3-14'];

function quittances(PDO $db, string $apiUrl, int $immeubleId): string
{
    $stmt = $db->prepare('SELECT id, nom, lot, loyer FROM locataires WHERE immeuble_id = ?');
    $stmt->execute([$immeubleId]);
    $locataires = $stmt->fetchAll();
    $ids = array_column($locataires, 'id');
    if (!$ids) return '<table></table>';

    $in = implode(',', array_fill(0, count($ids), '?'));
    $q = $db->prepare("SELECT locataire_id, iban FROM comptes WHERE locataire_id IN ($in)");
    $q->execute($ids);
    $ibans = $q->fetchAll(PDO::FETCH_KEY_PAIR);                           // one query, not N

    $soldes = json_decode(file_get_contents($apiUrl . '/soldes?ids=' . implode(',', $ids)), true); // one call
    $retards = array_flip(LOTS_EN_RETARD);                                // O(1) lookups

    $rows = [];
    foreach ($locataires as $l) {
        $retard = isset($retards[$l['lot']]) ? 'RETARD' : '';
        $rows[] = "<tr><td>{$l['nom']}</td><td>{$l['loyer']}</td><td>{$soldes[$l['id']]}</td><td>{$ibans[$l['id']]}</td><td>$retard</td></tr>";
    }
    return '<table>' . implode('', $rows) . '</table>';
}
