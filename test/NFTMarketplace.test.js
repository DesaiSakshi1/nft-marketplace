const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NFTMarketplace", function () {
  let nftMarketplace;
  let owner;
  let addr1;
  let addr2;
  let listingPrice;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();

    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    nftMarketplace = await NFTMarketplace.deploy();
    await nftMarketplace.waitForDeployment();

    listingPrice = await nftMarketplace.getListingPrice();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await nftMarketplace.owner()).to.equal(owner.address);
    });

    it("Should have correct initial listing price", async function () {
      expect(listingPrice).to.equal(ethers.parseEther("0.001"));
    });
  });

  describe("Token Creation", function () {
    it("Should create a token and list it on marketplace", async function () {
      const tokenURI = "https://example.com/token/1";
      const price = ethers.parseEther("1");

      await expect(
        nftMarketplace.connect(addr1).createToken(tokenURI, price, {
          value: listingPrice,
        })
      )
        .to.emit(nftMarketplace, "MarketItemCreated")
        .withArgs(1, addr1.address, await nftMarketplace.getAddress(), price, false);

      const marketItems = await nftMarketplace.fetchMarketItems();
      expect(marketItems.length).to.equal(1);
      expect(marketItems[0].price).to.equal(price);
    });

    it("Should fail if listing price is not paid", async function () {
      const tokenURI = "https://example.com/token/1";
      const price = ethers.parseEther("1");

      await expect(
        nftMarketplace.connect(addr1).createToken(tokenURI, price, {
          value: 0,
        })
      ).to.be.revertedWith("Must pay listing price");
    });

    it("Should fail if price is zero", async function () {
      const tokenURI = "https://example.com/token/1";
      const price = 0;

      await expect(
        nftMarketplace.connect(addr1).createToken(tokenURI, price, {
          value: listingPrice,
        })
      ).to.be.revertedWith("Price must be at least 1 wei");
    });
  });

  describe("Market Sales", function () {
    beforeEach(async function () {
      const tokenURI = "https://example.com/token/1";
      const price = ethers.parseEther("1");

      await nftMarketplace.connect(addr1).createToken(tokenURI, price, {
        value: listingPrice,
      });
    });

    it("Should execute market sale", async function () {
      const price = ethers.parseEther("1");

      await expect(
        nftMarketplace.connect(addr2).createMarketSale(1, {
          value: price,
        })
      )
        .to.emit(nftMarketplace, "MarketItemSold")
        .withArgs(1, addr1.address, addr2.address, price);

      const myNFTs = await nftMarketplace.connect(addr2).fetchMyNFTs();
      expect(myNFTs.length).to.equal(1);
      expect(myNFTs[0].owner).to.equal(addr2.address);
    });

    it("Should fail if wrong price is submitted", async function () {
      const wrongPrice = ethers.parseEther("0.5");

      await expect(
        nftMarketplace.connect(addr2).createMarketSale(1, {
          value: wrongPrice,
        })
      ).to.be.revertedWith("Please submit the asking price");
    });

    it("Should transfer listing fee to contract owner", async function () {
      const price = ethers.parseEther("1");
      const initialBalance = await ethers.provider.getBalance(owner.address);

      await nftMarketplace.connect(addr2).createMarketSale(1, {
        value: price,
      });

      const finalBalance = await ethers.provider.getBalance(owner.address);
      expect(finalBalance).to.be.gt(initialBalance);
    });
  });

  describe("Reselling", function () {
    beforeEach(async function () {
      const tokenURI = "https://example.com/token/1";
      const price = ethers.parseEther("1");

      await nftMarketplace.connect(addr1).createToken(tokenURI, price, {
        value: listingPrice,
      });

      await nftMarketplace.connect(addr2).createMarketSale(1, {
        value: price,
      });
    });

    it("Should allow owner to resell token", async function () {
      const newPrice = ethers.parseEther("2");

      await nftMarketplace.connect(addr2).resellToken(1, newPrice, {
        value: listingPrice,
      });

      const marketItems = await nftMarketplace.fetchMarketItems();
      expect(marketItems.length).to.equal(1);
      expect(marketItems[0].price).to.equal(newPrice);
      expect(marketItems[0].seller).to.equal(addr2.address);
    });

    it("Should fail if non-owner tries to resell", async function () {
      const newPrice = ethers.parseEther("2");

      await expect(
        nftMarketplace.connect(addr1).resellToken(1, newPrice, {
          value: listingPrice,
        })
      ).to.be.revertedWith("Only item owner can perform this operation");
    });
  });

  describe("Fetching Functions", function () {
    beforeEach(async function () {
      // Create 3 tokens
      for (let i = 1; i <= 3; i++) {
        await nftMarketplace.connect(addr1).createToken(
          `https://example.com/token/${i}`,
          ethers.parseEther("1"),
          { value: listingPrice }
        );
      }

      // addr2 buys token 1
      await nftMarketplace.connect(addr2).createMarketSale(1, {
        value: ethers.parseEther("1"),
      });
    });

    it("Should fetch unsold market items", async function () {
      const items = await nftMarketplace.fetchMarketItems();
      expect(items.length).to.equal(2);
    });

    it("Should fetch user's NFTs", async function () {
      const myNFTs = await nftMarketplace.connect(addr2).fetchMyNFTs();
      expect(myNFTs.length).to.equal(1);
      expect(myNFTs[0].tokenId).to.equal(1);
    });

    it("Should fetch items listed by user", async function () {
      const listedItems = await nftMarketplace.connect(addr1).fetchItemsListed();
      expect(listedItems.length).to.equal(2);
    });
  });

  describe("Listing Price Management", function () {
    it("Should allow owner to update listing price", async function () {
      const newPrice = ethers.parseEther("0.002");
      await nftMarketplace.updateListingPrice(newPrice);
      expect(await nftMarketplace.getListingPrice()).to.equal(newPrice);
    });

    it("Should fail if non-owner tries to update listing price", async function () {
      const newPrice = ethers.parseEther("0.002");
      await expect(
        nftMarketplace.connect(addr1).updateListingPrice(newPrice)
      ).to.be.reverted;
    });
  });
});