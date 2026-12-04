// SPDX-License-Identifier: MIT
pragma solidity 0.8.35;
import {BasicAccount} from "@bloxchain/contracts/account/BasicAccount.sol";
import {BasicFactory} from "@bloxchain/contracts/factory/BasicFactory.sol";
import {EngineBlox} from "@bloxchain/contracts/core/lib/EngineBlox.sol";
import {IRuntimeRBAC} from "@bloxchain/contracts/core/access/interface/IRuntimeRBAC.sol";
import {IGuardController} from "@bloxchain/contracts/core/execution/interface/IGuardController.sol";
import {ResearchReceipt} from "../src/ResearchReceipt.sol";

interface PolicyVm {
    function prank(address sender) external;
    function addr(uint256 key) external returns (address);
    function sign(uint256 key, bytes32 digest) external returns (uint8, bytes32, bytes32);
    function expectRevert() external;
    function expectRevert(bytes calldata) external;
}
/// @dev Local EVM integration with the installed Bloxchain 2.0.0 contracts.
/// Uses real owner-signed configuration; no storage injection or self-call impersonation.
abstract contract BloxchainPolicyFixture {
    PolicyVm constant vm = PolicyVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint256 OWNER_KEY = uint256(keccak256("leash local test owner v1"));
    uint256 EXECUTOR_KEY = uint256(keccak256("leash local test executor v1"));
    address owner;
    address executor;
    address BROADCASTER = address(0x1111);
    address RECOVERY = address(0x2222);
    BasicAccount account;
    BasicFactory factory;
    ResearchReceipt receipt;
    bytes32 constant ROLE = keccak256("LEASH_RESEARCH_EXECUTOR");
    bytes32 constant OPERATION = keccak256("LEASH_RECEIPT");
    bytes32 REQUEST = keccak256("request");
    bytes32 RESULT = keccak256("public report");

    function createFactory() internal virtual returns (BasicFactory) {
        return new BasicFactory(address(new BasicAccount()));
    }
    bool internal previewOnly;
    function setUp() public virtual {
        owner = vm.addr(OWNER_KEY); executor = vm.addr(EXECUTOR_KEY);
        factory = createFactory();
        if (previewOnly) {
            account = BasicAccount(payable(factory.predictClone(owner,owner,0,REQUEST)));
            receipt = new ResearchReceipt(address(this));
            return;
        }
        vm.prank(owner);
        account = BasicAccount(payable(factory.cloneBloxDeterministic(owner, BROADCASTER, RECOVERY, 1 days, 0, REQUEST)));
        receipt = new ResearchReceipt(address(this));
        receipt.authorize(REQUEST, address(account), uint64(block.timestamp + 1 days));
        EngineBlox.TxAction[] memory actions = new EngineBlox.TxAction[](2);
        actions[0] = EngineBlox.TxAction.SIGN_META_REQUEST_AND_APPROVE;
        actions[1] = EngineBlox.TxAction.EXECUTE_META_REQUEST_AND_APPROVE;
        IGuardController.GuardConfigAction[] memory guard = new IGuardController.GuardConfigAction[](2);
        guard[0] = IGuardController.GuardConfigAction(IGuardController.GuardConfigActionType.REGISTER_FUNCTION, abi.encode("submitReceipt(bytes32,bytes32)", "LEASH_RECEIPT", actions));
        guard[1] = IGuardController.GuardConfigAction(IGuardController.GuardConfigActionType.ADD_TARGET_TO_WHITELIST, abi.encode(ResearchReceipt.submitReceipt.selector, address(receipt)));
        _configure(true, abi.encode(guard));
        IRuntimeRBAC.RoleConfigAction[] memory roles = new IRuntimeRBAC.RoleConfigAction[](8);
        roles[0] = IRuntimeRBAC.RoleConfigAction(IRuntimeRBAC.RoleConfigActionType.CREATE_ROLE, abi.encode("LEASH_RESEARCH_EXECUTOR", uint256(1)));
        roles[1] = IRuntimeRBAC.RoleConfigAction(IRuntimeRBAC.RoleConfigActionType.ADD_WALLET, abi.encode(ROLE, executor));
        roles[2] = _permission(ROLE, ResearchReceipt.submitReceipt.selector, uint16(1 << 3));
        roles[3] = _permission(ROLE, account.requestAndApproveExecution.selector, uint16(1 << 3));
        bytes32 broadcastRole = keccak256("LEASH_RECEIPT_BROADCASTER");
        roles[4] = IRuntimeRBAC.RoleConfigAction(IRuntimeRBAC.RoleConfigActionType.CREATE_ROLE, abi.encode("LEASH_RECEIPT_BROADCASTER", uint256(1)));
        roles[5] = IRuntimeRBAC.RoleConfigAction(IRuntimeRBAC.RoleConfigActionType.ADD_WALLET, abi.encode(broadcastRole, BROADCASTER));
        roles[6] = _permission(broadcastRole, ResearchReceipt.submitReceipt.selector, uint16(1 << 6));
        roles[7] = _permission(broadcastRole, account.requestAndApproveExecution.selector, uint16(1 << 6));
        _configure(false, abi.encode(roles));
    }
    function _permission(bytes32 role, bytes4 selector, uint16 bitmap) internal pure returns (IRuntimeRBAC.RoleConfigAction memory) {
        bytes4[] memory handlers = new bytes4[](1);
        handlers[0] = ResearchReceipt.submitReceipt.selector;
        return IRuntimeRBAC.RoleConfigAction(IRuntimeRBAC.RoleConfigActionType.ADD_FUNCTION_TO_ROLE, abi.encode(role, EngineBlox.FunctionPermission(selector, bitmap, handlers)));
    }
    function _meta(uint256 key, address target, bytes4 selector, bytes4 handler, bytes32 operation, bytes memory params) internal returns (EngineBlox.MetaTransaction memory meta) {
        EngineBlox.MetaTxParams memory auth = account.createMetaTxParams(address(account), handler, EngineBlox.TxAction.SIGN_META_REQUEST_AND_APPROVE, 3600, 1e12, vm.addr(key));
        vm.prank(vm.addr(key));
        meta = account.generateUnsignedMetaTransactionForNew(vm.addr(key), target, 0, 5_000_000, operation, selector, params, auth);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, meta.message);
        meta.signature = abi.encodePacked(r, s, v);
    }
    function _configure(bool guard, bytes memory params) internal {
        bytes4 selector = guard ? account.executeGuardConfigBatch.selector : account.executeRoleConfigBatch.selector;
        bytes4 handler = guard ? account.guardConfigBatchRequestAndApprove.selector : account.roleConfigBatchRequestAndApprove.selector;
        vm.prank(owner);
        bytes32 operation = account.getFunctionSchema(selector).operationType;
        EngineBlox.MetaTransaction memory meta = _meta(OWNER_KEY, address(account), selector, handler, operation, params);
        vm.prank(BROADCASTER);
        uint256 id = guard ? account.guardConfigBatchRequestAndApprove(meta) : account.roleConfigBatchRequestAndApprove(meta);
        vm.prank(owner);
        require(account.getTransaction(id).status == EngineBlox.TxStatus.COMPLETED, "configuration inner failure");
    }
    function testRestrictedExecutorSubmitsThroughAccount() public {
        EngineBlox.MetaTransaction memory meta = _meta(EXECUTOR_KEY, address(receipt), ResearchReceipt.submitReceipt.selector, account.requestAndApproveExecution.selector, OPERATION, abi.encode(REQUEST, RESULT));
        vm.prank(BROADCASTER);
        uint256 id = account.requestAndApproveExecution(meta);
        vm.prank(owner);
        require(account.getTransaction(id).status == EngineBlox.TxStatus.COMPLETED, "execution inner failure");
        require(receipt.receipts(REQUEST) == RESULT);
        require(account.owner() == owner);
    }
    function testBloxchainRejectsDisallowedTarget() public {
        ResearchReceipt forbidden = new ResearchReceipt(address(this));
        forbidden.authorize(REQUEST, address(account), uint64(block.timestamp + 1 days));
        EngineBlox.MetaTransaction memory meta = _meta(EXECUTOR_KEY, address(forbidden), ResearchReceipt.submitReceipt.selector, account.requestAndApproveExecution.selector, OPERATION, abi.encode(REQUEST, RESULT));
        vm.prank(BROADCASTER); vm.expectRevert(abi.encodeWithSignature("TargetNotWhitelisted(address,bytes4)",address(forbidden),ResearchReceipt.submitReceipt.selector)); account.requestAndApproveExecution(meta);
        require(forbidden.receipts(REQUEST) == bytes32(0));
    }
    function testBloxchainRejectsExecutorAdministration() public {
        IRuntimeRBAC.RoleConfigAction[] memory actions = new IRuntimeRBAC.RoleConfigAction[](1);
        actions[0] = IRuntimeRBAC.RoleConfigAction(IRuntimeRBAC.RoleConfigActionType.CREATE_ROLE, abi.encode("ESCALATED", uint256(1)));
        vm.prank(executor); vm.expectRevert(); account.executeRoleConfigBatch(actions);
        require(account.owner() == owner);
    }
    function testDeterministicCloneCannotMintTwice() public {
        require(factory.predictClone(owner, owner, 0, REQUEST) == address(account));
        require(factory.isClone(address(account)));
        vm.prank(owner); vm.expectRevert(); factory.cloneBloxDeterministic(owner, BROADCASTER, RECOVERY, 1 days, 0, REQUEST);
    }
}

contract BloxchainPolicyTest is BloxchainPolicyFixture {}
