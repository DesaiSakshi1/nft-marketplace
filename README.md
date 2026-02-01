# NFT Marketplace & Auction Platform

A full-featured decentralized NFT marketplace built with Solidity, featuring both fixed-price sales and time-based auctions. This project demonstrates production-ready smart contract development with comprehensive security measures and gas optimization.

## 🚀 Features

### NFT Marketplace
- **Mint & List NFTs**: Create ERC-721 tokens with metadata and list them for sale
- **Buy & Sell**: Purchase NFTs at fixed prices with secure escrow
- **Resell Functionality**: List previously purchased NFTs back on the marketplace
- **Listing Fees**: Platform fee system for marketplace sustainability
- **Query Functions**: Fetch market items, user NFTs, and listed items

### NFT Auction System
- **Timed Auctions**: Create auctions with customizable duration (5 minutes to 30 days)
- **Competitive Bidding**: Place bids with automatic refund for outbid users
- **Secure Escrow**: NFTs held in contract during auction
- **Platform Fees**: 2.5% fee on successful auctions
- **Cancel Option**: Sellers can cancel auctions with no bids
- **Withdraw System**: Outbid bidders can safely withdraw their funds

## 🛠️ Technology Stack

- **Solidity ^0.8.20**: Smart contract development
- **Hardhat 3**: Development environment and testing framework
- **OpenZeppelin Contracts**: Secure, audited contract libraries
- **ERC-721**: NFT token standard
- **Node.js & npm**: Package management

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- MetaMask or similar Web3 wallet
- Basic understanding of Ethereum and smart contracts

## 🔧 Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd nft-marketplace
```

2. **Install dependencies**
```bash
npm install
```

3. **Compile contracts**
```bash
npx hardhat compile
```

## 🏗️ Project Structure
```
nft-marketplace/
├── contracts/
│   ├── NFTMarketplace.sol    # Main marketplace contract
│   └── NFTAuction.sol         # Auction contract
├── scripts/
│   └── deploy.js              # Deployment script
├── test/
│   ├── NFTMarketplace.test.js # Marketplace tests
│   └── NFTAuction.test.js     # Auction tests
├── hardhat.config.ts          # Hardhat configuration
└── README.md
```

## 📝 Smart Contracts

### NFTMarketplace.sol

**Key Functions:**
- `createToken(tokenURI, price)`: Mint NFT and list on marketplace
- `createMarketSale(tokenId)`: Purchase listed NFT
- `resellToken(tokenId, price)`: Relist owned NFT
- `fetchMarketItems()`: Get all unsold items
- `fetchMyNFTs()`: Get user's owned NFTs
- `fetchItemsListed()`: Get user's listed items

**Security Features:**
- Reentrancy protection through careful state management
- Owner-only functions for admin operations
- Price validation and payment verification
- Transfer safety checks

### NFTAuction.sol

**Key Functions:**
- `createAuction(nftContract, tokenId, startingPrice, duration)`: Start new auction
- `placeBid(auctionId)`: Place bid on active auction
- `endAuction(auctionId)`: Finalize completed auction
- `cancelAuction(auctionId)`: Cancel auction with no bids
- `withdraw(auctionId)`: Withdraw outbid funds

**Security Features:**
- ReentrancyGuard from OpenZeppelin
- Time-based validation
- Bidder fund management
- Secure NFT transfers

## 🧪 Testing

The project includes comprehensive test suites covering:

**NFTMarketplace Tests:**
- Deployment verification
- Token creation and listing
- Market sales execution
- Reselling functionality
- Query functions
- Access control

**NFTAuction Tests:**
- Auction creation and validation
- Bidding mechanism
- Auction completion
- Cancellation logic
- Fund withdrawal
- Edge cases and security

Run tests:
```bash
npx hardhat test
```

## 🚀 Deployment

Deploy to local Hardhat network:
```bash
npx hardhat run scripts/deploy.js
```

Deploy to testnet (e.g., Sepolia):
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

**Note**: Update `hardhat.config.ts` with your network configuration and private keys.

## 🔐 Security Considerations

- **Reentrancy Protection**: Uses checks-effects-interactions pattern
- **Access Control**: Owner-only functions for critical operations
- **Input Validation**: All user inputs validated
- **Safe Math**: Solidity 0.8+ built-in overflow protection
- **Tested Code**: Comprehensive test coverage
- **OpenZeppelin**: Using industry-standard secure libraries

## 💡 Gas Optimization

- Efficient storage patterns
- Minimal storage writes
- Optimized loops and iterations
- Compiler optimization enabled
- Batch operations where possible

## 🔮 Future Enhancements

- [ ] ERC-1155 multi-token support
- [ ] Royalty system (ERC-2981)
- [ ] Lazy minting
- [ ] IPFS integration
- [ ] Offer/bidding system for fixed-price items
- [ ] Collection management
- [ ] Advanced search and filtering
- [ ] GraphQL API integration

## 📚 Learning Resources

- [Solidity Documentation](https://docs.soliditylang.org/)
- [Hardhat Documentation](https://hardhat.org/docs)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)
- [Ethereum Development](https://ethereum.org/developers)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Developer

Created as a portfolio project demonstrating:
- Advanced Solidity development
- Smart contract security best practices
- Testing and deployment workflows
- Production-ready code quality
- Gas optimization techniques
- Industry-standard tools and libraries

---

**Built with ❤️ for Web3**