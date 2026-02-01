// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract NFTAuction is ReentrancyGuard, Ownable {
    struct Auction {
        address nftContract;
        uint256 tokenId;
        address payable seller;
        uint256 startingPrice;
        uint256 highestBid;
        address payable highestBidder;
        uint256 endTime;
        bool ended;
        bool exists;
    }

    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => mapping(address => uint256)) public pendingReturns;
    
    uint256 public auctionCounter;
    uint256 public platformFee = 250; // 2.5% fee (250 basis points)
    
    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed nftContract,
        uint256 indexed tokenId,
        address seller,
        uint256 startingPrice,
        uint256 endTime
    );
    
    event BidPlaced(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 amount
    );
    
    event AuctionEnded(
        uint256 indexed auctionId,
        address winner,
        uint256 amount
    );
    
    event AuctionCancelled(uint256 indexed auctionId);

    constructor() Ownable(msg.sender) {}

    function createAuction(
        address nftContract,
        uint256 tokenId,
        uint256 startingPrice,
        uint256 duration
    ) external returns (uint256) {
        require(startingPrice > 0, "Starting price must be greater than 0");
        require(duration >= 300, "Duration must be at least 5 minutes");
        require(duration <= 30 days, "Duration cannot exceed 30 days");

        IERC721 nft = IERC721(nftContract);
        require(nft.ownerOf(tokenId) == msg.sender, "You don't own this NFT");
        require(
            nft.getApproved(tokenId) == address(this) || 
            nft.isApprovedForAll(msg.sender, address(this)),
            "Contract not approved to transfer NFT"
        );

        auctionCounter++;
        uint256 auctionId = auctionCounter;
        uint256 endTime = block.timestamp + duration;

        auctions[auctionId] = Auction({
            nftContract: nftContract,
            tokenId: tokenId,
            seller: payable(msg.sender),
            startingPrice: startingPrice,
            highestBid: 0,
            highestBidder: payable(address(0)),
            endTime: endTime,
            ended: false,
            exists: true
        });

        nft.transferFrom(msg.sender, address(this), tokenId);

        emit AuctionCreated(
            auctionId,
            nftContract,
            tokenId,
            msg.sender,
            startingPrice,
            endTime
        );

        return auctionId;
    }

    function placeBid(uint256 auctionId) external payable nonReentrant {
        Auction storage auction = auctions[auctionId];
        
        require(auction.exists, "Auction does not exist");
        require(block.timestamp < auction.endTime, "Auction has ended");
        require(!auction.ended, "Auction already finalized");
        require(msg.sender != auction.seller, "Seller cannot bid");
        
        uint256 minBid = auction.highestBid > 0 ? auction.highestBid : auction.startingPrice;
        require(msg.value > minBid, "Bid must be higher than current highest bid");

        if (auction.highestBidder != address(0)) {
            pendingReturns[auctionId][auction.highestBidder] += auction.highestBid;
        }

        auction.highestBid = msg.value;
        auction.highestBidder = payable(msg.sender);

        emit BidPlaced(auctionId, msg.sender, msg.value);
    }

    function endAuction(uint256 auctionId) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        
        require(auction.exists, "Auction does not exist");
        require(block.timestamp >= auction.endTime, "Auction has not ended yet");
        require(!auction.ended, "Auction already ended");

        auction.ended = true;

        IERC721 nft = IERC721(auction.nftContract);

        if (auction.highestBidder != address(0)) {
            // Calculate platform fee
            uint256 fee = (auction.highestBid * platformFee) / 10000;
            uint256 sellerAmount = auction.highestBid - fee;

            // Transfer NFT to winner
            nft.transferFrom(address(this), auction.highestBidder, auction.tokenId);

            // Transfer funds to seller
            auction.seller.transfer(sellerAmount);
            
            // Transfer fee to owner
            payable(owner()).transfer(fee);

            emit AuctionEnded(auctionId, auction.highestBidder, auction.highestBid);
        } else {
            // No bids, return NFT to seller
            nft.transferFrom(address(this), auction.seller, auction.tokenId);
            emit AuctionEnded(auctionId, address(0), 0);
        }
    }

    function cancelAuction(uint256 auctionId) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        
        require(auction.exists, "Auction does not exist");
        require(msg.sender == auction.seller, "Only seller can cancel");
        require(!auction.ended, "Auction already ended");
        require(auction.highestBidder == address(0), "Cannot cancel auction with bids");

        auction.ended = true;

        IERC721 nft = IERC721(auction.nftContract);
        nft.transferFrom(address(this), auction.seller, auction.tokenId);

        emit AuctionCancelled(auctionId);
    }

    function withdraw(uint256 auctionId) external nonReentrant {
        uint256 amount = pendingReturns[auctionId][msg.sender];
        require(amount > 0, "No funds to withdraw");

        pendingReturns[auctionId][msg.sender] = 0;
        payable(msg.sender).transfer(amount);
    }

    function getAuction(uint256 auctionId) external view returns (Auction memory) {
        require(auctions[auctionId].exists, "Auction does not exist");
        return auctions[auctionId];
    }

    function setPlatformFee(uint256 newFee) external onlyOwner {
        require(newFee <= 1000, "Fee cannot exceed 10%");
        platformFee = newFee;
    }

    function getTimeLeft(uint256 auctionId) external view returns (uint256) {
        Auction memory auction = auctions[auctionId];
        require(auction.exists, "Auction does not exist");
        
        if (block.timestamp >= auction.endTime) {
            return 0;
        }
        return auction.endTime - block.timestamp;
    }
}