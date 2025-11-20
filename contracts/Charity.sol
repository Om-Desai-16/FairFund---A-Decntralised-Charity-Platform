// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Charity {
    struct NGO {
        uint256 id;
        string name;
        address owner;
        string description;
        uint256 targetAmount;
        uint256 currentFunds;
        bool verified;
    }

    event NgoRegistered(uint256 indexed ngoId, address indexed owner, string name);
    event DonationMade(
        uint256 indexed ngoId,
        address indexed donor,
        uint256 amount,
        string donorName,
        string ipfsHash,
        uint256 timestamp
    );

    NGO[] private ngos;

    function registerNGO(
        string memory name,
        string memory description,
        uint256 targetAmount
    ) external returns (uint256) {
        require(bytes(name).length > 0, "Name required");
        require(bytes(description).length > 0, "Description required");
        require(targetAmount > 0, "Target > 0");
        uint256 id = ngos.length;
        ngos.push(
            NGO({
                id: id,
                name: name,
                owner: msg.sender,
                description: description,
                targetAmount: targetAmount,
                currentFunds: 0,
                verified: true
            })
        );
        emit NgoRegistered(id, msg.sender, name);
        return id;
    }

    function donate(uint256 ngoId, string memory donorName, string memory ipfsHash) external payable {
        require(ngoId < ngos.length, "Invalid NGO");
        require(msg.value > 0, "No ETH");
        NGO storage g = ngos[ngoId];
        g.currentFunds += msg.value;
        emit DonationMade(ngoId, msg.sender, msg.value, donorName, ipfsHash, block.timestamp);
    }

    function getNGOCount() external view returns (uint256) {
        return ngos.length;
    }

    function getNGO(uint256 id) external view returns (
        uint256 ngoId,
        string memory name,
        address owner,
        string memory description,
        uint256 targetAmount,
        uint256 currentFunds,
        bool verified
    ) {
        require(id < ngos.length, "Invalid NGO");
        NGO storage g = ngos[id];
        return (g.id, g.name, g.owner, g.description, g.targetAmount, g.currentFunds, g.verified);
    }

    function withdraw(uint256 ngoId, uint256 amount) external {
        require(ngoId < ngos.length, "Invalid NGO");
        NGO storage g = ngos[ngoId];
        require(msg.sender == g.owner, "Not owner");
        require(amount <= g.currentFunds, "Exceeds funds");
        g.currentFunds -= amount;
        (bool ok, ) = g.owner.call{value: amount}("");
        require(ok, "Withdraw failed");
    }
}
