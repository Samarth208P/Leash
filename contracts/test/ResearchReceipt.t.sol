// SPDX-License-Identifier: MIT
pragma solidity 0.8.35;
import {ResearchReceipt} from "../src/ResearchReceipt.sol";

interface Vm {
    function prank(address sender) external;
    function expectRevert(bytes4 selector) external;
    function warp(uint256 timestamp) external;
}
contract AccountFixture {
    function submit(ResearchReceipt receipt, bytes32 id, bytes32 result) external { receipt.submitReceipt(id, result); }
}
contract ResearchReceiptTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    ResearchReceipt receipt;
    AccountFixture account;
    bytes32 constant REQUEST = keccak256("request");
    bytes32 constant RESULT = keccak256("public-report");
    function setUp() public {
        receipt = new ResearchReceipt(address(this));
        account = new AccountFixture();
        receipt.authorize(REQUEST, address(account), uint64(block.timestamp + 1 days));
    }
    function testReceiptAndIdempotentReplay() public {
        account.submit(receipt, REQUEST, RESULT);
        account.submit(receipt, REQUEST, RESULT);
        require(receipt.receipts(REQUEST) == RESULT);
    }
    function testRejectsUnrestrictedExecutorKey() public {
        vm.prank(address(0x1234)); vm.expectRevert(ResearchReceipt.Unauthorized.selector);
        receipt.submitReceipt(REQUEST, RESULT);
    }
    function testRejectsEOAAsGovernedAccount() public {
        vm.expectRevert(ResearchReceipt.InvalidPermission.selector);
        receipt.authorize(keccak256("other"), address(0x1234), uint64(block.timestamp + 1 days));
    }
    function testRejectsUnauthorizedPolicyChange() public {
        vm.prank(address(account)); vm.expectRevert(ResearchReceipt.Unauthorized.selector);
        receipt.authorize(REQUEST, address(account), uint64(block.timestamp + 2 days));
    }
    function testRejectsChangedReceipt() public {
        account.submit(receipt, REQUEST, RESULT);
        vm.expectRevert(ResearchReceipt.ReceiptConflict.selector);
        account.submit(receipt, REQUEST, keccak256("altered"));
    }
    function testRevocationAndExpiry() public {
        receipt.revoke(REQUEST);
        vm.expectRevert(ResearchReceipt.Unauthorized.selector); account.submit(receipt, REQUEST, RESULT);
        receipt.authorize(REQUEST, address(account), uint64(block.timestamp + 10));
        vm.warp(block.timestamp + 10);
        vm.expectRevert(ResearchReceipt.Unauthorized.selector); account.submit(receipt, REQUEST, RESULT);
    }
    function testFuzzOnlyAuthorizedAccount(address caller, bytes32 result) public {
        if (caller == address(account)) return;
        vm.prank(caller); vm.expectRevert(ResearchReceipt.Unauthorized.selector);
        receipt.submitReceipt(REQUEST, result);
    }
}
