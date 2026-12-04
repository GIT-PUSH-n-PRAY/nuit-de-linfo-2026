// GreenSkill demo (JavaScript): the same waste as the C# example, in a Node script.
// Before: one fetch per tenant, awaited in sequence, and string building with +=.
// Run /greenskill-analyser examples/ to see it flagged (GS-JS-01, GS-JS-06).

export async function exportBalances(tenants, baseUrl) {
  let csv = "id;solde\n";
  for (const t of tenants) {
    const res = await fetch(`${baseUrl}/balance/${t.id}`);
    const { balance } = await res.json();
    csv += t.id + ";" + balance + "\n";
  }
  return csv;
}

export function watchBalances(baseUrl, onChange) {
  // polls every 500 ms, even when nothing changed and the tab is hidden
  return setInterval(async () => onChange(await (await fetch(`${baseUrl}/balances`)).json()), 500);
}
