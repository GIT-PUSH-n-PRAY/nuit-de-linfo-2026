namespace Salvia.Loyers;

/// <summary>A tenant of a managed building.</summary>
public sealed record Tenant(int Id, string Name, string Lot, decimal Rent, decimal Charges, int DaysLate);

/// <summary>
/// The remote accounting service (a web service in production). The demo uses an in-process fake that
/// counts calls and simulates network latency, so the number of round trips can be measured.
/// </summary>
public interface IBalanceService
{
    /// <summary>One tenant's outstanding balance: one HTTP request.</summary>
    Task<decimal> GetBalanceAsync(int tenantId);

    /// <summary>Every requested tenant's balance in one HTTP request (POST /balances).</summary>
    Task<IReadOnlyDictionary<int, decimal>> GetBalancesAsync(IReadOnlyCollection<int> tenantIds);
}

public sealed class FakeBalanceService(TimeSpan latency) : IBalanceService
{
    private int _calls;
    public int Calls => _calls;

    public static decimal BalanceOf(int id) => id % 7 == 0 ? 120m + id : 0m;

    public async Task<decimal> GetBalanceAsync(int tenantId)
    {
        Interlocked.Increment(ref _calls);
        if (latency > TimeSpan.Zero) await Task.Delay(latency);
        return BalanceOf(tenantId);
    }

    public async Task<IReadOnlyDictionary<int, decimal>> GetBalancesAsync(IReadOnlyCollection<int> tenantIds)
    {
        Interlocked.Increment(ref _calls);
        if (latency > TimeSpan.Zero) await Task.Delay(latency);
        return tenantIds.Distinct().ToDictionary(id => id, BalanceOf);
    }
}

public static class Sample
{
    public static List<Tenant> Tenants(int n) =>
        Enumerable.Range(1, n)
            .Select(i => new Tenant(i, $"Locataire {i}", $"B{i / 20}-{i % 20:00}", 650m + i % 13 * 25, 80m + i % 5 * 10, i % 9 == 0 ? 45 : i % 4))
            .ToList();
}
