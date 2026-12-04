using System.Globalization;
using System.Text;

namespace Salvia.Loyers;

/// <summary>
/// "After" version, as GreenSkill fixes it: same output, byte for byte (see the tests).
/// GS-CS-01 StringBuilder, GS-CS-02 one batched call, GS-CS-03 one shared HttpClient, GS-CS-04 enumerate once.
/// </summary>
public static class RentReportGreen
{
    private static readonly HttpClient Http = new();

    public static async Task<string> BuildCsvAsync(IReadOnlyList<Tenant> tenants, IBalanceService service)
    {
        var balances = await service.GetBalancesAsync(tenants.Select(t => t.Id).ToList());
        var sb = new StringBuilder(32 + tenants.Count * 48);
        sb.Append("id;nom;lot;loyer;charges;solde\n");
        foreach (var t in tenants)
        {
            sb.Append(t.Id).Append(';').Append(t.Name).Append(';').Append(t.Lot).Append(';')
              .Append(t.Rent.ToString(CultureInfo.CurrentCulture)).Append(';')
              .Append(t.Charges.ToString(CultureInfo.CurrentCulture)).Append(';')
              .Append(balances[t.Id].ToString(CultureInfo.CurrentCulture)).Append('\n');
        }
        return sb.ToString();
    }

    public static string LateSummary(IEnumerable<Tenant> tenants)
    {
        int count = 0;
        decimal total = 0;
        foreach (var t in tenants)
        {
            if (t.DaysLate <= 30) continue;
            count++;
            total += t.Rent + t.Charges;
        }
        return count > 0 ? $"{count} locataires en retard, {total} EUR" : "aucun retard";
    }

    public static async Task<int> PushToPortalAsync(string csv, Uri portal)
    {
        using var res = await Http.PostAsync(portal, new StringContent(csv));
        return (int)res.StatusCode;
    }
}
