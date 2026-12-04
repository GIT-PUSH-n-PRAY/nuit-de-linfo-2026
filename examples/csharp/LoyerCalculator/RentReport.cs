namespace Salvia.Loyers;

/// <summary>
/// "Before" version: the monthly rent statement as it is often first written. It works, and it wastes:
/// string concatenation in a loop, one web-service call per tenant, a new HttpClient per export,
/// and a LINQ query enumerated three times. Run /greenskill-analyser on this folder.
/// </summary>
public static class RentReport
{
    public static async Task<string> BuildCsvAsync(IReadOnlyList<Tenant> tenants, IBalanceService service)
    {
        string csv = "id;nom;lot;loyer;charges;solde\n";
        foreach (var t in tenants)
        {
            var balance = await service.GetBalanceAsync(t.Id);
            csv += t.Id + ";" + t.Name + ";" + t.Lot + ";" + t.Rent + ";" + t.Charges + ";" + balance + "\n";
        }
        return csv;
    }

    public static string LateSummary(IEnumerable<Tenant> tenants)
    {
        var late = tenants.Where(t => t.DaysLate > 30);
        if (late.Count() > 0)
            return $"{late.Count()} locataires en retard, {late.Sum(t => t.Rent + t.Charges)} EUR";
        return "aucun retard";
    }

    public static async Task<int> PushToPortalAsync(string csv, Uri portal)
    {
        using var http = new HttpClient();
        var res = await http.PostAsync(portal, new StringContent(csv));
        return (int)res.StatusCode;
    }
}
