using Salvia.Loyers;
using Xunit;

public class RentReportTests
{
    private static readonly List<Tenant> Tenants = Sample.Tenants(500);

    [Fact]
    public async Task Green_csv_is_identical_to_the_original()
    {
        var before = await RentReport.BuildCsvAsync(Tenants, new FakeBalanceService(TimeSpan.Zero));
        var after = await RentReportGreen.BuildCsvAsync(Tenants, new FakeBalanceService(TimeSpan.Zero));
        Assert.Equal(before, after);
    }

    [Fact]
    public async Task Green_csv_calls_the_balance_service_once()
    {
        var before = new FakeBalanceService(TimeSpan.Zero);
        var after = new FakeBalanceService(TimeSpan.Zero);
        await RentReport.BuildCsvAsync(Tenants, before);
        await RentReportGreen.BuildCsvAsync(Tenants, after);
        Assert.Equal(Tenants.Count, before.Calls);
        Assert.Equal(1, after.Calls);
    }

    [Fact]
    public void Late_summary_is_identical()
    {
        Assert.Equal(RentReport.LateSummary(Tenants), RentReportGreen.LateSummary(Tenants));
        var none = Tenants.Where(t => t.DaysLate <= 30).ToList();
        Assert.Equal("aucun retard", RentReportGreen.LateSummary(none));
        Assert.Equal(RentReport.LateSummary(none), RentReportGreen.LateSummary(none));
    }

    [Fact]
    public async Task Empty_list_gives_the_header_only()
    {
        var empty = new List<Tenant>();
        Assert.Equal(await RentReport.BuildCsvAsync(empty, new FakeBalanceService(TimeSpan.Zero)),
                     await RentReportGreen.BuildCsvAsync(empty, new FakeBalanceService(TimeSpan.Zero)));
    }
}
