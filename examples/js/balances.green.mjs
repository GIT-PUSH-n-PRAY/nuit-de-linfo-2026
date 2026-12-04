// The same export after GreenSkill: one batched request instead of one per tenant (GS-JS-01),
// an array joined once instead of += (GS-JS-06), and a watcher that waits for the server to say
// something changed (Server-Sent Events) and pauses while the tab is hidden (GS-JS-03).

export async function exportBalances(tenants, baseUrl) {
  const ids = tenants.map((t) => t.id).join(",");
  const balances = await (await fetch(`${baseUrl}/balances?ids=${ids}`)).json(); // { [id]: balance }
  return "id;solde\n" + tenants.map((t) => `${t.id};${balances[t.id]}\n`).join("");
}

export function watchBalances(baseUrl, onChange) {
  let source = null;
  const open = () => {
    source = new EventSource(`${baseUrl}/balances/stream`);
    source.onmessage = (e) => onChange(JSON.parse(e.data));
  };
  const onVisibility = () => {
    if (document.hidden) source?.close();
    else open();
  };
  open();
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    source?.close();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
