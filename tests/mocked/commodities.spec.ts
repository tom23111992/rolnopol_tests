import { RENDERED_TIMEOUT } from '@data/ui.data';
import { expect, test } from '@fixtures';
import { COMMODITY_PRICES, EMPTY_PORTFOLIO, PORTFOLIO } from '@mocks/data/commodities.mock-data';

test.describe('Commodities page with mocked API', { tag: '@mocked' }, () => {
  for (const role of ['withData', 'empty'] as const) {
    test.describe(`logged in as ${role}`, () => {
      test.use({ loggedInAs: role });

      test.beforeEach(async ({ apiMock }) => {
        await apiMock.setFeatureFlags({ financialCommoditiesEnabled: true });
      });

      test('lists current prices and the user portfolio', async ({
        apiMock,
        commoditiesPage,
        uiStep,
      }) => {
        await apiMock.respondWith('v1/commodities/prices', { prices: COMMODITY_PRICES });
        await apiMock.respondWith('v1/commodities/portfolio', PORTFOLIO);

        await uiStep('user opens the commodities page', async () => {
          await commoditiesPage.open();
        });

        await uiStep('current prices are listed', async () => {
          await expect(commoditiesPage.priceRows).toHaveCount(COMMODITY_PRICES.length);
          await expect(commoditiesPage.priceRow('WHEAT').getByRole('cell')).toHaveText([
            'WHEAT',
            '812.40',
            '820.52',
            '804.28',
            '2030-06-01T10:00:00Z',
          ]);
          await expect(commoditiesPage.pricesStamp).toHaveText(
            'Prices snapshot hour (UTC): 2030-06-01T10:00:00Z',
          );
        });

        await uiStep('portfolio holdings and summary are shown', async () => {
          await expect(commoditiesPage.holdingRows).toHaveCount(PORTFOLIO.holdings.length);
          await expect(commoditiesPage.holdingRow('CORN').getByRole('cell').last()).toHaveText(
            '-44.90',
          );
          await expect(commoditiesPage.portfolioSummary).toContainText('Invested 2675.00 ROL');
          await expect(commoditiesPage.portfolioSummary).toContainText('P/L 11.10 ROL');
        });
      });

      test('shows empty portfolio and price error states', async ({
        apiMock,
        commoditiesPage,
        uiStep,
      }) => {
        await apiMock.failWith('v1/commodities/prices', 503, 'Market closed');
        await apiMock.respondWith('v1/commodities/portfolio', EMPTY_PORTFOLIO);

        await uiStep('user opens the commodities page', async () => {
          await commoditiesPage.open();
        });

        await uiStep('price error and empty portfolio are shown', async () => {
          await expect(commoditiesPage.pricesError).toBeVisible();
          await expect(commoditiesPage.priceRows).toHaveCount(0);
          await expect(commoditiesPage.portfolioEmpty).toBeVisible();
          await expect(commoditiesPage.holdingRows).toHaveCount(0);
        });
      });

      test('shows the portfolio error when the response is not valid JSON', async ({
        apiMock,
        commoditiesPage,
        uiStep,
      }) => {
        test.fail(
          true,
          'Known bug: apiService treats an unparsable body with status 200 as a successful empty response',
        );
        await apiMock.respondWith('v1/commodities/prices', { prices: COMMODITY_PRICES });
        await apiMock.respondWithRaw('v1/commodities/portfolio', 200, '{"holdings": [');

        await uiStep('user opens the commodities page', async () => {
          await commoditiesPage.open();
        });

        await uiStep('portfolio error is shown and prices are listed', async () => {
          await expect(
            commoditiesPage.portfolioError
              .or(commoditiesPage.portfolioEmpty)
              .filter({ visible: true }),
          ).toBeVisible();
          await expect(commoditiesPage.portfolioError).toBeVisible({ timeout: RENDERED_TIMEOUT });
          await expect(commoditiesPage.holdingRows).toHaveCount(0);
          await expect(commoditiesPage.priceRows).toHaveCount(COMMODITY_PRICES.length);
        });
      });

      test('treats prices in an unexpected format as no prices', async ({
        apiMock,
        commoditiesPage,
        uiStep,
      }) => {
        await apiMock.respondWith('v1/commodities/prices', { prices: 'WHEAT=812.40' });
        await apiMock.respondWith('v1/commodities/portfolio', EMPTY_PORTFOLIO);

        await uiStep('user opens the commodities page', async () => {
          await commoditiesPage.open();
        });

        await uiStep('no prices are shown without an error', async () => {
          await expect(commoditiesPage.pricesStamp).toHaveText('No prices available.');
          await expect(commoditiesPage.priceRows).toHaveCount(0);
          await expect(commoditiesPage.pricesError).toBeHidden();
        });
      });
    });
  }
});
