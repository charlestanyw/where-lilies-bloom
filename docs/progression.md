# Where Lilies Bloom progression

The player can build immediately. Earnings unlock small changes around the clearing. Spending on a room never reduces lifetime earnings. No streak or daily return is required.

## Current pacing

- Start with 60 coins. The proposed 4 × 3 extension costs 36. A player who chooses a smaller house can save the balance for shop upgrades.
- Plant two trios. After 30 seconds, six stems make two Lake bouquets for 48 coins. The planted lilies stay in place and the cart earns 13 coins per hour.
- Return after another 30 minutes. Two stems of each colour make all three posies for another 36 coins. This route completes the four pressed petals and reveals the bees at 75 lifetime coins. The player can instead sell two more Lake bouquets for 48 coins.
- At full bloom the 120-coin stall raises passive income from 13 to 19.5 coins per hour. The 480-coin boutique raises it to 26. The passive payback periods are roughly 18.5 and 74 hours at six blooms, excluding bouquet sales.
- String lights arrive at 300 earned and koi at 900. Bag shows lifetime milestones independently from the spendable balance.

## Neighbourhood stories

Open Neighbourhood in Florist or Bag. New requests and replies also appear at the mailbox. A return after 15 minutes or more can show earnings, cuttings and new mail. The player can ignore this prompt and walk away.

1. Press all four bouquet recipes to unlock June’s lakeside picnic. Deliver any bouquet. A ceramic vase matching the wrapping paper appears on cottage tables.
2. At 300 lifetime earnings Sol requests flowers for the evening market. Complete the delivery to choose Amber, Rose or Mist glass. Revisit the reply to change the finish freely.
3. At 900 lifetime earnings the koi arrive and requests rotate between Fern, Sol and June. Each posy pays 12 coins plus a 12-coin tip. Nine deliveries tell an interwoven story. After the ninth, the requests repeat without replacing the first nine postcards.

Only delivery consumes stems. Opening a letter never reserves flowers. The story extension of the v4 save commits each order ID, sale, reply and reward together. The original paper choices occupy at most nine album slots. Special replies and the latest repeat reply are retained independently. A request never expires. The only temporary state is the garden shortcut back to a specific wrapping choice.

## Verification

Run `node --test` and `node build.cjs`. Serve the release folder as described in the README. Run `node qa/stories.cjs` with Playwright, Chrome and WebKit installed to load an isolated pre-update save, return over a milestone, deliver requests and verify the persisted results. Override LILIES_URL to run against the public game in fresh contexts.
