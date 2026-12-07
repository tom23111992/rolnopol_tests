import { RENDERED_TIMEOUT } from '@data/ui.data';
import { expect, test } from '@fixtures';
import {
  HARVEST_FESTIVAL,
  TODAY_ALERTS,
  UPCOMING_ALERTS,
  alertsResponse,
} from '@mocks/data/alerts.mock-data';
import { INVALID_RESPONSES } from '@mocks/data/invalid-responses.mock-data';

test.describe('Alerts page with mocked API', { tag: '@mocked' }, () => {
  test('renders today and upcoming alerts from the API', async ({
    apiMock,
    alertsPage,
    uiStep,
  }) => {
    await apiMock.respondWith('v1/alerts', alertsResponse(TODAY_ALERTS, UPCOMING_ALERTS));

    await uiStep('user opens the alerts page', async () => {
      await alertsPage.open();
    });

    await uiStep('today and upcoming alerts are listed', async () => {
      await expect(alertsPage.todayCount).toHaveText(String(TODAY_ALERTS.length));
      await expect(alertsPage.todayAlerts).toHaveCount(TODAY_ALERTS.length);
      await expect(alertsPage.alertCard('Hail Storm Warning')).toContainText('critical');
      await expect(alertsPage.alertCard('Hail Storm Warning')).toContainText('Cover greenhouses.');
      await expect(alertsPage.upcomingCount).toHaveText(String(UPCOMING_ALERTS.length));
      await expect(alertsPage.upcomingAlerts).toContainText(['Wheat Price Drop']);
    });
  });

  test('filters alerts by severity and text on the client side', async ({
    apiMock,
    alertsPage,
    uiStep,
  }) => {
    await apiMock.respondWith('v1/alerts', alertsResponse(TODAY_ALERTS));

    await uiStep('user opens the alerts page', async () => {
      await alertsPage.open();
      await expect(alertsPage.todayAlerts).toHaveCount(TODAY_ALERTS.length);
    });

    await uiStep('filter by severity shows only matching alerts', async () => {
      await alertsPage.severityFilter.selectOption('high');
      await expect(alertsPage.todayAlerts).toHaveCount(1);
      await expect(alertsPage.todayAlerts).toContainText(['Locust Swarm Nearby']);
    });

    await uiStep('text search shows only matching alerts', async () => {
      await alertsPage.severityFilter.selectOption('');
      await alertsPage.searchInput.fill('frost');
      await expect(alertsPage.todayAlerts).toHaveCount(1);
      await expect(alertsPage.todayAlerts).toContainText(['Ground Frost']);
    });
  });

  test('shows an empty state when there are no alerts', async ({ apiMock, alertsPage, uiStep }) => {
    await apiMock.respondWith('v1/alerts', alertsResponse([]));

    await uiStep('user opens the alerts page', async () => {
      await alertsPage.open();
    });

    await uiStep('empty state is shown', async () => {
      await expect(alertsPage.todayCount).toHaveText('0');
      await expect(alertsPage.todayList).toHaveText('No alerts for today.');
    });
  });

  test('shows a celebration banner when the feature is enabled', async ({
    apiMock,
    alertsPage,
    uiStep,
  }) => {
    await apiMock.setFeatureFlags({ celebrationEventsEnabled: true });
    await apiMock.respondWith('v1/alerts', alertsResponse(TODAY_ALERTS));
    await apiMock.respondWith('v1/alerts/celebration-events', {
      celebrationEvents: [HARVEST_FESTIVAL],
    });

    await uiStep('user opens the alerts page', async () => {
      await alertsPage.open();
    });

    await uiStep('celebration banner is shown', async () => {
      await expect(alertsPage.celebrationSection).toBeVisible();
      await expect(alertsPage.celebrationSection).toContainText(HARVEST_FESTIVAL.bannerTitle);
      await expect(alertsPage.celebrationSection).toContainText(HARVEST_FESTIVAL.dateLabel);
    });
  });

  test('treats alerts with missing lists as no alerts', async ({ apiMock, alertsPage, uiStep }) => {
    await apiMock.respondWith('v1/alerts', { today: null, upcoming: {}, history: null });

    await uiStep('user opens the alerts page', async () => {
      await alertsPage.open();
    });

    await uiStep('empty state is shown without errors', async () => {
      await expect(alertsPage.todayCount).toHaveText('0');
      await expect(alertsPage.todayList).toHaveText('No alerts for today.');
      await expect(alertsPage.notifications.error).toHaveCount(0);
    });
  });

  for (const response of INVALID_RESPONSES) {
    test(`shows an error notification for ${response.name}`, async ({
      apiMock,
      alertsPage,
      uiStep,
    }) => {
      await apiMock.respondWithRaw('v1/alerts', response.status, response.body);

      await uiStep('user opens the alerts page', async () => {
        await alertsPage.open();
      });

      await uiStep('error notification is shown and no alerts are listed', async () => {
        await expect(alertsPage.notifications.errorWith(response.expectedError)).toBeVisible();
        await expect(alertsPage.todayAlerts).toHaveCount(0);
        await expect(alertsPage.todayLoading).not.toHaveCount(0);
      });
    });
  }

  test('shows an error message from the API as plain text', async ({
    apiMock,
    alertsPage,
    uiStep,
  }) => {
    test.fail(true, 'Known bug: notifications insert the message with innerHTML, without escaping');
    const message = '<b id="injected">Region</b> not supported';
    await apiMock.failWith('v1/alerts', 400, message);

    await uiStep('user opens the alerts page', async () => {
      await alertsPage.open();
    });

    await uiStep('error message is shown as plain text', async () => {
      await expect(alertsPage.notifications.errorMessage).toBeVisible();
      await expect(alertsPage.notifications.errorMessage).toHaveText(`Error: ${message}`, {
        timeout: RENDERED_TIMEOUT,
      });
    });
  });
});
