const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("NFTAuction", function () {
  let nftMarketplace;
  let nftAuction;
  let owner;
  let seller;
  let bidder1;
  let bidder2;
  let listingPrice;

  beforeEach(async function () {
    [owner, seller, bidder1, bidder2] = await ethers.getSigners();

    // Deploy NFTMarketplace
    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    nftMarketplace = await NFTMarketplace.deploy();
    await nftMarketplace.waitForDeployment();

    // Deploy NFTAuction
    const NFTAuction = await ethers.getContractFactory("NFTAuction");
    nftAuction = await NFTAuction.deploy();
    await nftAuction.waitForDeployment();

    listingPrice = await nftMarketplace.getListingPrice();

    // Create an NFT
    await nftMarketplace.connect(seller).createToken(
      "https://example.com/token/1",
      ethers.parseEther("1"),
      { value: listingPrice }
    );

    // Buy the NFT so seller owns it
    await nftMarketplace.connect(seller).createMarketSale(1, {
      value: ethers.parseEther("1"),
    });
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await nftAuction.owner()).to.equal(owner.address);
    });

    it("Should have correct platform fee", async function () {
      expect(await nftAuction.platformFee()).to.equal(250);
    });
  });

  describe("Auction Creation", function () {
    it("Should create an auction successfully", async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);

      const duration = 3600; // 1 hour
      const startingPrice = ethers.parseEther("0.5");

      await expect(
        nftAuction.connect(seller).createAuction(
          await nftMarketplace.getAddress(),
          1,
          startingPrice,
          duration
        )
      )
        .to.emit(nftAuction, "AuctionCreated")
        .withArgs(
          1,
          await nftMarketplace.getAddress(),
          1,
          seller.address,
          startingPrice,
          await time.latest() + duration + 1
        );

      const auction = await nftAuction.getAuction(1);
      expect(auction.seller).to.equal(seller.address);
      expect(auction.startingPrice).to.equal(startingPrice);
    });

    it("Should fail if starting price is zero", async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);

      await expect(
        nftAuction.connect(seller).createAuction(
          await nftMarketplace.getAddress(),
          1,
          0,
          3600
        )
      ).to.be.revertedWith("Starting price must be greater than 0");
    });

    it("Should fail if duration is too short", async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);

      await expect(
        nftAuction.connect(seller).createAuction(
          await nftMarketplace.getAddress(),
          1,
          ethers.parseEther("0.5"),
          100 // Less than 5 minutes
        )
      ).to.be.revertedWith("Duration must be at least 5 minutes");
    });

    it("Should fail if NFT is not approved", async function () {
      await expect(
        nftAuction.connect(seller).createAuction(
          await nftMarketplace.getAddress(),
          1,
          ethers.parseEther("0.5"),
          3600
        )
      ).to.be.revertedWith("Contract not approved to transfer NFT");
    });

    it("Should fail if user doesn't own the NFT", async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);

      await expect(
        nftAuction.connect(bidder1).createAuction(
          await nftMarketplace.getAddress(),
          1,
          ethers.parseEther("0.5"),
          3600
        )
      ).to.be.revertedWith("You don't own this NFT");
    });
  });

  describe("Bidding", function () {
    beforeEach(async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);
      await nftAuction.connect(seller).createAuction(
        await nftMarketplace.getAddress(),
        1,
        ethers.parseEther("0.5"),
        3600
      );
    });

    it("Should place a bid successfully", async function () {
      const bidAmount = ethers.parseEther("1");

      await expect(
        nftAuction.connect(bidder1).placeBid(1, { value: bidAmount })
      )
        .to.emit(nftAuction, "BidPlaced")
        .withArgs(1, bidder1.address, bidAmount);

      const auction = await nftAuction.getAuction(1);
      expect(auction.highestBid).to.equal(bidAmount);
      expect(auction.highestBidder).to.equal(bidder1.address);
    });

    it("Should allow multiple bids", async function () {
      await nftAuction.connect(bidder1).placeBid(1, { value: ethers.parseEther("1") });
      await nftAuction.connect(bidder2).placeBid(1, { value: ethers.parseEther("2") });

      const auction = await nftAuction.getAuction(1);
      expect(auction.highestBid).to.equal(ethers.parseEther("2"));
      expect(auction.highestBidder).to.equal(bidder2.address);
    });

    it("Should fail if bid is not higher than current highest", async function () {
      await nftAuction.connect(bidder1).placeBid(1, { value: ethers.parseEther("1") });

      await expect(
        nftAuction.connect(bidder2).placeBid(1, { value: ethers.parseEther("0.5") })
      ).to.be.revertedWith("Bid must be higher than current highest bid");
    });

    it("Should fail if seller tries to bid", async function () {
      await expect(
        nftAuction.connect(seller).placeBid(1, { value: ethers.parseEther("1") })
      ).to.be.revertedWith("Seller cannot bid");
    });

    it("Should fail if auction has ended", async function () {
      await time.increase(3601); // Move past auction end time

      await expect(
        nftAuction.connect(bidder1).placeBid(1, { value: ethers.parseEther("1") })
      ).to.be.revertedWith("Auction has ended");
    });
  });

  describe("Ending Auction", function () {
    beforeEach(async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);
      await nftAuction.connect(seller).createAuction(
        await nftMarketplace.getAddress(),
        1,
        ethers.parseEther("0.5"),
        3600
      );
    });

    it("Should end auction with winner", async function () {
      const bidAmount = ethers.parseEther("1");
      await nftAuction.connect(bidder1).placeBid(1, { value: bidAmount });

      await time.increase(3601);

      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);

      await expect(nftAuction.connect(seller).endAuction(1))
        .to.emit(nftAuction, "AuctionEnded")
        .withArgs(1, bidder1.address, bidAmount);

      // Check NFT transferred to winner
      expect(await nftMarketplace.ownerOf(1)).to.equal(bidder1.address);

      // Check seller received payment (minus platform fee)
      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);
      expect(sellerBalanceAfter).to.be.gt(sellerBalanceBefore);
    });

    it("Should return NFT to seller if no bids", async function () {
      await time.increase(3601);

      await nftAuction.connect(seller).endAuction(1);

      expect(await nftMarketplace.ownerOf(1)).to.equal(seller.address);
    });

    it("Should fail if auction hasn't ended yet", async function () {
      await nftAuction.connect(bidder1).placeBid(1, { value: ethers.parseEther("1") });

      await expect(nftAuction.connect(seller).endAuction(1))
        .to.be.revertedWith("Auction has not ended yet");
    });

    it("Should fail if auction already ended", async function () {
      await time.increase(3601);
      await nftAuction.connect(seller).endAuction(1);

      await expect(nftAuction.connect(seller).endAuction(1))
        .to.be.revertedWith("Auction already ended");
    });

    it("Should transfer platform fee to owner", async function () {
      const bidAmount = ethers.parseEther("1");
      await nftAuction.connect(bidder1).placeBid(1, { value: bidAmount });

      await time.increase(3601);

      const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);

      await nftAuction.connect(seller).endAuction(1);

      const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);
      const expectedFee = (bidAmount * 250n) / 10000n;

      expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(expectedFee);
    });
  });

  describe("Cancel Auction", function () {
    beforeEach(async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);
      await nftAuction.connect(seller).createAuction(
        await nftMarketplace.getAddress(),
        1,
        ethers.parseEther("0.5"),
        3600
      );
    });

    it("Should cancel auction with no bids", async function () {
      await expect(nftAuction.connect(seller).cancelAuction(1))
        .to.emit(nftAuction, "AuctionCancelled")
        .withArgs(1);

      expect(await nftMarketplace.ownerOf(1)).to.equal(seller.address);
    });

    it("Should fail if non-seller tries to cancel", async function () {
      await expect(
        nftAuction.connect(bidder1).cancelAuction(1)
      ).to.be.revertedWith("Only seller can cancel");
    });

    it("Should fail if auction has bids", async function () {
      await nftAuction.connect(bidder1).placeBid(1, { value: ethers.parseEther("1") });

      await expect(
        nftAuction.connect(seller).cancelAuction(1)
      ).to.be.revertedWith("Cannot cancel auction with bids");
    });
  });

  describe("Withdraw", function () {
    beforeEach(async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);
      await nftAuction.connect(seller).createAuction(
        await nftMarketplace.getAddress(),
        1,
        ethers.parseEther("0.5"),
        3600
      );
    });

    it("Should allow outbid bidder to withdraw", async function () {
      await nftAuction.connect(bidder1).placeBid(1, { value: ethers.parseEther("1") });
      await nftAuction.connect(bidder2).placeBid(1, { value: ethers.parseEther("2") });

      const balanceBefore = await ethers.provider.getBalance(bidder1.address);

      const tx = await nftAuction.connect(bidder1).withdraw(1);
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;

      const balanceAfter = await ethers.provider.getBalance(bidder1.address);

      expect(balanceAfter + gasUsed - balanceBefore).to.equal(ethers.parseEther("1"));
    });

    it("Should fail if no funds to withdraw", async function () {
      await expect(
        nftAuction.connect(bidder1).withdraw(1)
      ).to.be.revertedWith("No funds to withdraw");
    });
  });

  describe("Platform Fee Management", function () {
    it("Should allow owner to update platform fee", async function () {
      await nftAuction.setPlatformFee(500); // 5%
      expect(await nftAuction.platformFee()).to.equal(500);
    });

    it("Should fail if fee exceeds 10%", async function () {
      await expect(
        nftAuction.setPlatformFee(1001)
      ).to.be.revertedWith("Fee cannot exceed 10%");
    });

    it("Should fail if non-owner tries to update fee", async function () {
      await expect(
        nftAuction.connect(seller).setPlatformFee(500)
      ).to.be.reverted;
    });
  });

  describe("Get Time Left", function () {
    it("Should return correct time left", async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);
      await nftAuction.connect(seller).createAuction(
        await nftMarketplace.getAddress(),
        1,
        ethers.parseEther("0.5"),
        3600
      );

      const timeLeft = await nftAuction.getTimeLeft(1);
      expect(timeLeft).to.be.closeTo(3600n, 5n);
    });

    it("Should return 0 if auction has ended", async function () {
      await nftMarketplace.connect(seller).approve(await nftAuction.getAddress(), 1);
      await nftAuction.connect(seller).createAuction(
        await nftMarketplace.getAddress(),
        1,
        ethers.parseEther("0.5"),
        3600
      );

      await time.increase(3601);

      const timeLeft = await nftAuction.getTimeLeft(1);
      expect(timeLeft).to.equal(0);
    });
  });
});