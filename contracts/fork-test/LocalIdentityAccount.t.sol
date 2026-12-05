// SPDX-License-Identifier: MIT
pragma solidity 0.8.35;

import {BloxchainPolicyFixture} from "../test/BloxchainPolicy.t.sol";
import {BasicFactory} from "@bloxchain/contracts/factory/BasicFactory.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";

interface DemoVm {
    function warp(uint256) external;
    function activeFork() external view returns (uint256);
    function envOr(string calldata, bytes32) external view returns (bytes32);
    function envOr(string calldata, string calldata) external view returns (string memory);
    function envOr(string calldata, address) external view returns (address);
    function envOr(string calldata, uint256) external view returns (uint256);
}

interface ProxyFactory {
    function deployProxy(address, uint256, bytes calldata) external returns (address);
}

interface LocalRegistrar {
    function makeCommitment(string calldata, address, bytes32, address, address, uint64, bytes32)
        external
        view
        returns (bytes32);
    function commit(bytes32) external;
    function register(string calldata, address, bytes32, address, address, uint64, address, bytes32) external;
    function MIN_COMMITMENT_AGE() external view returns (uint256);
}

interface TestToken {
    function mint(address, uint256) external;
    function approve(address, uint256) external returns (bool);
}

interface NameRegistry {
    function register(string calldata, address, address, address, uint256, uint64) external returns (uint256);
    function getOwner(uint256) external view returns (address);
}

interface Resolver {
    function setText(bytes calldata, string calldata, string calldata) external;
}

interface Universal {
    function resolve(bytes calldata, bytes calldata) external view returns (bytes memory, address);
}

interface IdentityRegistry {
    function register(string calldata) external returns (uint256);
    function ownerOf(uint256) external view returns (address);
    function tokenURI(uint256) external view returns (string memory);
}

/// Local Foundry simulation. No broadcast calls. Uses a new parent in the fork only.
contract LocalIdentityAccount is BloxchainPolicyFixture {
    event log_named_string(string key, string value);
    event log_named_address(string key, address value);
    event log_named_uint(string key, uint256 value);
    using Strings for uint256;
    using Strings for address;

    struct Grant {
        address account;
        uint256 roleBitmap;
    }
    ProxyFactory constant proxies = ProxyFactory(address(bytes20(hex"da70306c98e97ece36f997a21368e53298572991")));
    address constant registryImpl = address(bytes20(hex"0822d199699f0a9d378617817a1439663234a126"));
    address constant resolverImpl = address(bytes20(hex"115eb53f0c60696633855f90b138178fb40b2b2c"));
    LocalRegistrar constant registrar = LocalRegistrar(address(bytes20(hex"f633e7fc17e2bbe0d0965d18ec1821dcb754a3d3")));
    TestToken constant token = TestToken(address(bytes20(hex"240b0316df57887dbbe58b586508b19e633a14aa")));
    IdentityRegistry constant identities =
        IdentityRegistry(address(bytes20(hex"8004a818bfb912233c491871b3d84c89a494bd9e")));
    Universal constant universal = Universal(address(bytes20(hex"eeeeeeee14d718c2b47d9923deab1335e144eeee")));
    string constant PARENT = "leash-local-fixture";
    string label;
    string name;
    string endpoint;

    function createFactory() internal pure override returns (BasicFactory) {
        return BasicFactory(address(bytes20(hex"d0b7fb73518a6f02a06213c909ecb9f410c48da8")));
    }

    // Forge calls setUp before run. Reject any attempt to use this without forked bytecode.
    function setUp() public override {
        require(block.chainid == 11155111 && address(identities).code.length > 0, "Sepolia state fork required");
        DemoVm local = DemoVm(address(vm));
        local.activeFork();
        previewOnly = local.envOr("LEASH_LOCAL_PREVIEW", uint256(0)) == 1;
        OWNER_KEY = local.envOr("LEASH_LOCAL_OWNER_KEY", OWNER_KEY);
        EXECUTOR_KEY = local.envOr("LEASH_LOCAL_EXECUTOR_KEY", EXECUTOR_KEY);
        REQUEST = local.envOr("LEASH_LOCAL_REQUEST", REQUEST);
        RESULT = local.envOr("LEASH_LOCAL_RESULT", RESULT);
        BROADCASTER = local.envOr("LEASH_LOCAL_BROADCASTER", BROADCASTER);
        RECOVERY = local.envOr("LEASH_LOCAL_RECOVERY", RECOVERY);
        endpoint = local.envOr("LEASH_LOCAL_ENDPOINT", string("https://example.invalid/local-fixture"));
        label = local.envOr("LEASH_LOCAL_LABEL", string("agent"));
        require(bytes(label).length > 0 && bytes(label).length <= 63, "invalid local label");
        name = string.concat(label, ".", PARENT, ".eth");
        super.setUp();
    }

    function testLocalIdentityAccount() public {
        uint256 agentId;
        require(
            block.chainid == 11155111 && (previewOnly || factory.isClone(address(account))), "local simulation only"
        );
        address issuer = vm.addr(uint256(keccak256("leash fork test issuer v1")));
        address writer = vm.addr(uint256(keccak256("leash fork test writer v1")));
        Grant[] memory grants = new Grant[](1);
        grants[0] = Grant(issuer, type(uint256).max / 15);
        address childRegistry =
            proxies.deployProxy(registryImpl, 1, abi.encodeWithSignature("initialize((address,uint256)[])", grants));
        grants[0].account = writer;
        address resolver = proxies.deployProxy(
            resolverImpl, 2, abi.encodeWithSignature("initialize((address,uint256)[],bytes[])", grants, new bytes[](0))
        );
        uint256 childExpiry = block.timestamp + registrar.MIN_COMMITMENT_AGE() + 1 + 1 days;
        emit log_named_address("Local receipt", address(receipt));
        emit log_named_address("Local child registry", childRegistry);
        emit log_named_address("Local resolver", resolver);
        emit log_named_address("Local issuer", issuer);
        emit log_named_address("Local writer", writer);
        emit log_named_address("Local owner", owner);
        emit log_named_uint("Local expiry", childExpiry);
        emit log_named_address("Local governed account", address(account));
        if (previewOnly) return;
        bytes32 secret = keccak256("disposable-fork-only");
        uint64 duration = 365 days;
        bytes32 commitment =
            registrar.makeCommitment(PARENT, issuer, secret, childRegistry, resolver, duration, bytes32(0));
        registrar.commit(commitment);
        DemoVm(address(vm)).warp(block.timestamp + registrar.MIN_COMMITMENT_AGE() + 1);
        token.mint(address(this), 1000e6);
        token.approve(address(registrar), 1000e6);
        registrar.register(PARENT, issuer, secret, childRegistry, resolver, duration, address(token), bytes32(0));
        vm.prank(issuer);
        NameRegistry(childRegistry).register(label, owner, address(0), resolver, 0, uint64(block.timestamp + 1 days));
        require(NameRegistry(childRegistry).getOwner(uint256(keccak256(bytes(label)))) == owner, "wrong child owner");

        string memory uri = string.concat(
            "data:application/json;base64,",
            Base64.encode(
                bytes(
                    string.concat(
                        '{"type":"https://eips.ethereum.org/EIPS/eip-8004#registration-v1","name":"',
                        name,
                        '","description":"Local fork fixture","services":[{"name":"ENS","endpoint":"',
                        name,
                        '"}],"governed_account":"',
                        address(account).toHexString(),
                        '"}'
                    )
                )
            )
        );
        uri = DemoVm(address(vm)).envOr("LEASH_LOCAL_URI", uri);
        vm.prank(owner);
        agentId = identities.register(uri);
        require(identities.ownerOf(agentId) == owner && _same(identities.tokenURI(agentId), uri), "identity readback");
        bytes memory dns = abi.encodePacked(
            bytes1(uint8(bytes(label).length)), label, bytes1(uint8(bytes(PARENT).length)), PARENT, hex"0365746800"
        );
        string memory key = string.concat(
            "agent-registration[0x0001000003aa36a7148004a818bfb912233c491871b3d84c89a494bd9e][", agentId.toString(), "]"
        );
        vm.prank(writer);
        Resolver(resolver).setText(dns, key, "1");
        string memory context = string.concat(
            '{"name":"',
            name,
            '","registry":"eip155:11155111:0x8004A818BFB912233c491871b3d84c89A494BD9e","agent_id":"',
            agentId.toString(),
            '","governed_account":',
            DemoVm(address(vm))
                .envOr("LEASH_LOCAL_ACCOUNT_JSON", string.concat('{"address":"', address(account).toHexString(), '"}')),
            "}"
        );
        vm.prank(writer);
        Resolver(resolver).setText(dns, "agent-context", context);
        vm.prank(writer);
        Resolver(resolver).setText(dns, "agent-endpoint[a2a]", endpoint);
        bytes32 node = keccak256(
            abi.encode(
                keccak256(abi.encode(keccak256(abi.encode(bytes32(0), keccak256("eth"))), keccak256(bytes(PARENT)))),
                keccak256(bytes(label))
            )
        );
        require(_same(_text(dns, node, key), "1"), "registration binding");
        require(_same(_text(dns, node, "agent-context"), context), "account discovery");
        require(_same(_text(dns, node, "agent-endpoint[a2a]"), endpoint), "endpoint readback");
        testRestrictedExecutorSubmitsThroughAccount();
        testBloxchainRejectsDisallowedTarget();
        emit log_named_string(
            "Local context hash", uint256(keccak256(bytes(_text(dns, node, "agent-context")))).toHexString(32)
        );
        emit log_named_string("Local endpoint", _text(dns, node, "agent-endpoint[a2a]"));
        emit log_named_string("Local name", name);
        emit log_named_uint("Local ERC-8004 agent ID", agentId);
        emit log_named_string("Local URI hash", uint256(keccak256(bytes(identities.tokenURI(agentId)))).toHexString(32));
        emit log_named_string("Local receipt hash", uint256(receipt.receipts(REQUEST)).toHexString(32));
    }

    function _text(bytes memory dns, bytes32 node, string memory key) internal view returns (string memory) {
        (bytes memory result,) = universal.resolve(dns, abi.encodeWithSignature("text(bytes32,string)", node, key));
        return abi.decode(result, (string));
    }

    function _same(string memory a, string memory b) internal pure returns (bool) {
        return keccak256(bytes(a)) == keccak256(bytes(b));
    }
}
