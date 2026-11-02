# NFT Marketplace & Auction Platform

![Solidity](https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-3-FFF100?logo=hardhat&logoColor=black)
![OpenZeppelin](https://img.shields.io/badge/OpenZeppelin-5.x-4E5EE4)
![License](https://img.shields.io/badge/License-MIT-green)

**Two Ethereum smart contracts that let people mint, sell, and auction NFTs, with the NFT held safely in escrow until the deal is done.**

This project is the backend of an NFT marketplace, written in Solidity. It has two contracts that work side by side:

- **`NFTMarketplace`** lets someone mint an NFT and list it at a fixed price. A buyer pays the price and the NFT moves to them. Buyers can list the NFT again later.
- **`NFTAuction`** lets the owner of any ERC-721 NFT put it up for a timed auction. People bid, the highest bid wins when the timer ends, and everyone who was outbid can get their money back.

Both contracts keep the NFT in the contract while a sale or auction is running, so neither side has to trust the other. The project includes a Hardhat test suite and a static demo page that shows how the interface could look.

> **Status:** this is a learning and portfolio project. It has **not been audited**. Use it on a local network or a testnet only, never with real funds.

<details>
<summary><b>New to NFTs? Key terms in plain English</b></summary>

- **NFT:** a unique digital token on a blockchain. Each one has its own ID and a link (token URI) to its details, such as an image.
- **ERC-721:** the standard that defines how unique NFTs behave, so all wallets and marketplaces can work with them.
- **Smart contract:** a program that lives on the blockchain and runs exactly as written.
- **Escrow:** the contract holds the NFT (or the money) temporarily, so nobody can cheat during a sale.
- **Wei / ETH:** ETH is the currency; wei is its smallest unit (1 ETH = 10^18 wei).
- **Gas:** the fee paid to the network for running a transaction.
- **Basis points:** a way to write percentages as whole numbers. 250 basis points = 2.5%.

</details>

---

## Technologies

- **Solidity 0.8.28** with the optimizer on (200 runs)
- **Hardhat 3** for compiling, testing, and deploying
- **OpenZeppelin Contracts 5.x**: `ERC721URIStorage`, `Ownable`, `ReentrancyGuard`
- **ethers.js 6** for the tests and the deploy script
- **Mocha + Chai** for the test suite
- **TypeScript** for the Hardhat configuration
- **HTML + ethers.js 5.7 (CDN)** for the demo page

---

## Features

**NFT Marketplace (`NFTMarketplace.sol`)**
- Mint an NFT and list it for sale in a single transaction
- Buy an NFT at a fixed price; the seller is paid and the NFT moves to the buyer
- Resell an NFT you bought by listing it again
- Listing fee (0.001 ETH by default) that the contract owner can change
- Read functions to get all unsold items, your own NFTs, and the items you listed
- Events (`MarketItemCreated`, `MarketItemSold`) so apps can follow activity

**NFT Auctions (`NFTAuction.sol`)**
- Auction any ERC-721 NFT you own for 5 minutes up to 30 days
- Place bids that must beat the current highest bid (or the starting price)
- Outbid bidders' money is saved for them and can be withdrawn at any time
- A 2.5% platform fee on successful auctions (the owner can adjust it, up to 10%)
- Sellers can cancel an auction as long as nobody has bid yet
- Events for every step (`AuctionCreated`, `BidPlaced`, `AuctionEnded`, `AuctionCancelled`)

**Safety and quality**
- Reentrancy protection on all money-moving auction functions
- Owner-only admin functions
- Input checks on prices, durations, ownership, and approvals
- 42 test cases covering both contracts

---

## What Users Can Do

| Who | What they can do |
|-----|------------------|
| **Creator / seller** | Mint an NFT with a token URI and a price, and pay the listing fee. The NFT is listed straight away. |
| **Buyer** | Browse unsold items, pay the asking price, and receive the NFT. |
| **Collector** | See the NFTs they own and list any of them again at a new price. |
| **Auction seller** | Approve the auction contract, then start an auction with a starting price and duration. Cancel it if there are no bids. |
| **Bidder** | Bid on a running auction. If someone outbids them, withdraw their money. |
| **Anyone** | End an auction once its time is up. The winner gets the NFT and the seller gets paid. |
| **Platform owner** | Change the listing price, change the auction fee (max 10%), and receive the fees. |

---

## Keyboard Shortcuts

Not applicable. This project is smart contracts and has no keyboard-driven interface. The terminal commands you will use most are listed in [How to Run](#how-to-run).

---

## The Process

**Fixed-price sale**

```mermaid
flowchart LR
    A["Seller calls createToken<br/>and pays the listing fee"] --> B["NFT is minted and held<br/>by the marketplace contract"]
    B --> C["Listed in fetchMarketItems"]
    C --> D["Buyer calls createMarketSale<br/>and pays the asking price"]
    D --> E["NFT goes to the buyer,<br/>seller is paid, fee goes to the owner"]
    E --> F["Buyer can call resellToken<br/>to list it again"]
    F --> B
```

**Auction**

```mermaid
flowchart LR
    A["Seller approves<br/>the auction contract"] --> B["createAuction:<br/>NFT moves into escrow"]
    B --> C["Bidders call placeBid"]
    C --> D["Previous top bid is saved<br/>for withdrawal"]
    C --> E["Timer runs out"]
    E --> F["Anyone calls endAuction"]
    F --> G["With bids: winner gets the NFT,<br/>seller gets 97.5%, owner gets 2.5%"]
    F --> H["No bids: NFT returns to the seller"]
```

---

## How I Built It

I built two small, separate contracts on top of OpenZeppelin's audited code instead of writing token logic from scratch. Each contract handles one job and does not depend on the other.

Design decisions worth knowing:

- **Escrow.** When an NFT is listed or auctioned, it is transferred into the contract. It only leaves when the sale or auction finishes.
- **Withdraw instead of automatic refunds.** When a bidder is outbid, their money is recorded in `pendingReturns` and they withdraw it themselves. This avoids one failing refund blocking the whole auction.
- **Reentrancy protection.** The auction functions that move money use OpenZeppelin's `ReentrancyGuard`. The marketplace updates its records before it sends any NFT or ETH.
- **Fees in basis points.** Solidity has no decimals, so the 2.5% fee is stored as `250` and calculated as `amount * 250 / 10000`.
- **Admin limits.** `Ownable` restricts admin functions to the owner, and the auction fee is capped at 10%.
- **Events everywhere.** Every important action emits an event so a frontend can follow what happens.
- **Tested with time travel.** The auction tests move the blockchain clock forward to check what happens when an auction ends.

<details>
<summary><b>Project structure</b></summary>

```
nft-marketplace/
├── contracts/
│   ├── NFTMarketplace.sol      # Fixed-price marketplace (ERC-721)
│   └── NFTAuction.sol          # Timed auctions with bidding and escrow
├── scripts/
│   └── deploy.js               # Deploys both contracts and saves addresses
├── test/
│   ├── NFTMarketplace.test.js  # 15 test cases
│   └── NFTAuction.test.js      # 27 test cases
├── demo.html                   # Static UI mockup (simulated, see below)
├── hardhat.config.ts           # Compiler and network settings
├── TECHNICAL.md                # Deeper technical walkthrough
├── SECURITY.md                 # Security notes
└── package.json
```

</details>

<details>
<summary><b>Function reference</b></summary>

**NFTMarketplace**

| Function | Who | What it does |
|----------|-----|--------------|
| `createToken(tokenURI, price)` | Anyone (pays listing fee) | Mints an NFT and lists it for sale |
| `createMarketSale(tokenId)` | Anyone (pays the price) | Buys a listed NFT |
| `resellToken(tokenId, price)` | NFT owner (pays listing fee) | Lists a bought NFT again |
| `fetchMarketItems()` | Anyone | Returns all unsold items |
| `fetchMyNFTs()` | Caller | Returns the NFTs the caller owns |
| `fetchItemsListed()` | Caller | Returns the items the caller listed |
| `getListingPrice()` / `updateListingPrice(price)` | Anyone / owner | Reads or changes the listing fee |

**NFTAuction**

| Function | Who | What it does |
|----------|-----|--------------|
| `createAuction(nftContract, tokenId, startingPrice, duration)` | NFT owner | Starts an auction and takes the NFT into escrow |
| `placeBid(auctionId)` | Anyone except the seller | Places a higher bid |
| `endAuction(auctionId)` | Anyone, after the end time | Pays out and transfers the NFT |
| `cancelAuction(auctionId)` | Seller | Cancels an auction that has no bids |
| `withdraw(auctionId)` | Outbid bidder | Takes back saved funds |
| `getAuction(auctionId)` / `getTimeLeft(auctionId)` | Anyone | Reads auction details and remaining time |
| `setPlatformFee(newFee)` | Owner | Changes the fee (max 1000 = 10%) |

</details>

Want more depth? See [TECHNICAL.md](TECHNICAL.md) and [SECURITY.md](SECURITY.md).

---

## What I Learned

> Edit these so they sound like you. They are based on how the project is built.

- **How NFT approvals work.** A contract can only move your NFT after you approve it, which is why an auction starts with an approval step.
- **Pull payments are safer than push payments.** Letting people withdraw their own money is more reliable than sending it to them automatically.
- **Reentrancy is a real risk.** Updating state before sending ETH, and using a guard, protects against a contract calling back into itself.
- **Percentages need integer maths.** Basis points let a contract handle fees without decimals.
- **Test the clock too.** Auctions depend on time, so the tests move the blockchain clock forward to check the end-of-auction behaviour.
- **Security is a set of trade-offs.** Writing down the limits of my own contracts (see below) taught me as much as writing the features.

---

## How It Could Be Improved

These are known limits of the current version.

- **Cancel a fixed-price listing.** There is no way to delist an NFT from the marketplace. Once listed, it stays in escrow until someone buys it.
- **Pay out listing fees safely.** The fee is held until a sale and then paid using the current listing price. Fees for items that never sell stay in the contract, and changing the price while items are listed can cause a mismatch.
- **Use safer ETH transfers.** Payments use `transfer()`, which can fail for contract wallets. A seller that cannot receive ETH could block an auction from ending. Switching to `call` with pull payments for sellers would fix this.
- **Connect the two contracts.** NFTs won through an auction are not tracked by the marketplace's records, so `fetchMyNFTs` and `resellToken` do not see them.
- **Make the fetch functions scale.** They loop over every token, which is fine for a demo but slow for a large marketplace. Add pagination or an indexer such as The Graph.
- **Add royalties.** Support ERC-2981 so creators earn from resales.
- **Store metadata properly.** Add IPFS upload for images and metadata.
- **Build a real frontend.** `demo.html` only simulates actions. A React app using ethers.js or wagmi could talk to the deployed contracts.
- **Get it reviewed.** Add static analysis (for example Slither), a coverage report, and an independent audit before any real use.

---

## How to Run

**Prerequisites**
- Node.js **22.10 or higher** (required by Hardhat 3)
- npm (comes with Node.js)

```bash
node -v
npm -v
```

**1. Clone the repository**

```bash
git clone https://github.com/DesaiSakshi1/nft-marketplace.git
cd nft-marketplace
```

**2. Install dependencies**

```bash
npm install --legacy-peer-deps
```

The `--legacy-peer-deps` flag is needed because two Hardhat plugins list slightly different peer versions.

**3. Compile the contracts**

```bash
npx hardhat compile
```

**4. Run the tests**

```bash
npx hardhat test
```

**5. Deploy to the local Hardhat network**

```bash
npx hardhat run scripts/deploy.js
```

This prints both contract addresses and saves them to `deployment-info.json`.

**6. Deploy to a testnet (for example Sepolia)**

Add a network entry to `hardhat.config.ts` with an RPC URL and your account key, then run:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

Keep your private key and RPC URL in environment variables or a `.env` file that is listed in `.gitignore`. Never commit them.

**7. Open the demo page**

Open `demo.html` in your browser. It is a static mockup of what the interface could look like: its buttons simulate transactions and show "Demo Mode" messages. It does not talk to the deployed contracts.

---

## Demo Video

[![Watch the demo](YOUR_THUMBNAIL_IMAGE_URL)](YOUR_VIDEO_URL)

_A short walkthrough: running the tests, deploying to the local network, and a tour of the demo page._

---

## License

Released under the MIT License.
