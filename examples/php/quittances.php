<?php
// GreenSkill demo (PHP): rent receipts for a building, written the wasteful way.
// Run /greenskill-analyser examples/ to see it flagged (GS-PHP-01..04, GS-SQL-01).

const LOTS_EN_RETARD = ['B0-01', 'B0-07', 'B1-03', 'B1-11', 'B2-05', 'B2-09', 'B3-02', 'B3-14'];

function quittances(PDO $db, string $apiUrl, int $immeubleId): string
{
    $locataires = $db->query("SELECT * FROM locataires WHERE immeuble_id = $immeubleId")->fetchAll();
    $html = '';
    for ($i = 0; $i < count($locataires); $i++) {                        // GS-PHP-03
        $l = $locataires[$i];
        $stmt = $db->prepare('SELECT iban FROM comptes WHERE locataire_id = ?');  // GS-PHP-01
        $stmt->execute([$l['id']]);
        $iban = $stmt->fetchColumn();
        $solde = json_decode(file_get_contents($apiUrl . '/solde/' . $l['id']), true);  // GS-PHP-02
        $retard = in_array($l['lot'], LOTS_EN_RETARD) ? 'RETARD' : '';    // GS-PHP-04
        $html .= "<tr><td>{$l['nom']}</td><td>{$l['loyer']}</td><td>{$solde['solde']}</td><td>$iban</td><td>$retard</td></tr>";
    }
    return "<table>$html</table>";
}
