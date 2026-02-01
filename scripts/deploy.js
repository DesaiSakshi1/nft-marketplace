import hre from "hardhat";
import { ethers } from "hardhat";
import fs from "fs";

async function main() {
    console.log("Starting deployment...\n");

    // Get the deployer account
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with account:", deployer.address);
    console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());
    console.log("\n");

    // Deploy NFTMarketplace
    console.log("Deploying NFTMarketplace...");
    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    const nftMarketplace = await NFTMarketplace.deploy();
    await nftMarketplace.waitForDeployment();
    const marketplaceAddress = await nftMarketplace.getAddress();
    console.log("✅ NFTMarketplace deployed to:", marketplaceAddress);

    // Get listing price
    const listingPrice = await nftMarketplace.getListingPrice();
    console.log("   Listing Price:", ethers.formatEther(listingPrice), "ETH");
    console.log("\n");

    // Deploy NFTAuction
    console.log("Deploying NFTAuction...");
    const NFTAuction = await ethers.getContractFactory("NFTAuction");
    const nftAuction = await NFTAuction.deploy();
    await nftAuction.waitForDeployment();
    const auctionAddress = await nftAuction.getAddress();
    console.log("✅ NFTAuction deployed to:", auctionAddress);

    // Get platform fee
    const platformFee = await nftAuction.platformFee();
    console.log("   Platform Fee:", platformFee.toString(), "basis points (", platformFee / 100, "%)");
    console.log("\n");

    // Summary
    console.log("========================================");
    console.log("📋 DEPLOYMENT SUMMARY");
    console.log("========================================");
    console.log("NFTMarketplace:", marketplaceAddress);
    console.log("NFTAuction    :", auctionAddress);
    console.log("Deployer      :", deployer.address);
    console.log("========================================");
    console.log("\n✨ Deployment completed successfully!");

    // Save deployment info
    const deploymentInfo = {
        network: hre.network.name,
        deployer: deployer.address,
        contracts: {
            NFTMarketplace: marketplaceAddress,
            NFTAuction: auctionAddress
        },
        timestamp: new Date().toISOString()
    };

    fs.writeFileSync(
        "deployment-info.json",
        JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("\n💾 Deployment info saved to deployment-info.json");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });