// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {YieldRouter} from "../../src/core/YieldRouter.sol";
import {IYieldRouter} from "../../src/interfaces/IYieldRouter.sol";
import {MockProtocolAdapter} from "../mocks/MockProtocolAdapter.sol";

contract YieldRouterTest is Test {
    YieldRouter public router;
    MockProtocolAdapter public adapter1;
    MockProtocolAdapter public adapter2;
    MockProtocolAdapter public adapter3;

    address public usdc = makeAddr("usdc");

    function setUp() public {
        router = new YieldRouter();

        adapter1 = new MockProtocolAdapter("Protocol A");
        adapter2 = new MockProtocolAdapter("Protocol B");
        adapter3 = new MockProtocolAdapter("Protocol C");

        // All support USDC
        adapter1.setSupported(usdc, true);
        adapter2.setSupported(usdc, true);
        adapter3.setSupported(usdc, true);

        adapter1.setBorrowSupported(usdc, true);
        adapter2.setBorrowSupported(usdc, true);
        adapter3.setBorrowSupported(usdc, true);
    }

    function test_GetBestSupplyAdapter() public {
        adapter1.setSupplyRate(usdc, 3e16); // 3%
        adapter2.setSupplyRate(usdc, 5e16); // 5% (best)
        adapter3.setSupplyRate(usdc, 4e16); // 4%

        address[] memory adapters = _adapters();
        address best = router.getBestSupplyAdapter(usdc, adapters);
        assertEq(best, address(adapter2));
    }

    function test_GetBestBorrowAdapter() public {
        adapter1.setBorrowRate(usdc, 8e16); // 8%
        adapter2.setBorrowRate(usdc, 5e16); // 5% (best = lowest)
        adapter3.setBorrowRate(usdc, 7e16); // 7%

        address[] memory adapters = _adapters();
        address best = router.getBestBorrowAdapter(usdc, adapters);
        assertEq(best, address(adapter2));
    }

    function test_GetAllRates() public {
        adapter1.setSupplyRate(usdc, 3e16);
        adapter1.setBorrowRate(usdc, 8e16);
        adapter2.setSupplyRate(usdc, 5e16);
        adapter2.setBorrowRate(usdc, 6e16);

        address[] memory adapters = new address[](2);
        adapters[0] = address(adapter1);
        adapters[1] = address(adapter2);

        IYieldRouter.RateInfo[] memory rates = router.getAllRates(usdc, adapters);
        assertEq(rates.length, 2);
        assertEq(rates[0].supplyRate, 3e16);
        assertEq(rates[1].supplyRate, 5e16);
        assertEq(keccak256(bytes(rates[0].protocolName)), keccak256("Protocol A"));
    }

    function test_UnsupportedTokenReturnsZero() public {
        address unsupported = makeAddr("unsupported");
        address[] memory adapters = _adapters();
        address best = router.getBestSupplyAdapter(unsupported, adapters);
        assertEq(best, address(0));
    }

    function _adapters() internal view returns (address[] memory) {
        address[] memory adapters = new address[](3);
        adapters[0] = address(adapter1);
        adapters[1] = address(adapter2);
        adapters[2] = address(adapter3);
        return adapters;
    }
}
