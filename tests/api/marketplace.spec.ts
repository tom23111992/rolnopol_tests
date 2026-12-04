import { INSUFFICIENT_FUNDS } from '@data/api.data';
import { expect, test } from '@fixtures';

test.describe('Marketplace API', { tag: '@api' }, () => {
  test('purchase without funds is rejected and the balance stays the same', async ({ apiFor }) => {
    const buyer = await apiFor('empty');
    const [offers, before] = await Promise.all([buyer.offers(), buyer.account()]);
    const offer = offers.data?.offers.find((item) => item.price > 0);
    expect(offer, 'an active offer with a price').toBeDefined();

    const purchase = await buyer.buy(offer?.id ?? 0);
    const after = await buyer.account();

    expect(purchase.status).toBe(400);
    expect(purchase.error).toContain(INSUFFICIENT_FUNDS);
    expect(after.data?.account.balance).toBe(before.data?.account.balance);
    expect(after.data?.account.transactions).toHaveLength(
      before.data?.account.transactions.length ?? 0,
    );
  });

  test("users see other users' active offers but not their own", async ({ apiFor }) => {
    const [seller, otherUser] = await Promise.all([apiFor('withData'), apiFor('empty')]);
    const [ownOffers, sellerView, otherView] = await Promise.all([
      seller.myOffers(),
      seller.offers(),
      otherUser.offers(),
    ]);
    const ownIds =
      ownOffers.data?.offers
        .filter((offer) => offer.status === 'active')
        .map((offer) => offer.id) ?? [];
    const idsSeenBySeller = sellerView.data?.offers.map((offer) => offer.id) ?? [];
    const idsSeenByOther = otherView.data?.offers.map((offer) => offer.id) ?? [];

    expect(ownIds).not.toHaveLength(0);
    expect(idsSeenBySeller.filter((id) => ownIds.includes(id))).toStrictEqual([]);
    expect(idsSeenByOther).toStrictEqual(expect.arrayContaining(ownIds));
  });
});
