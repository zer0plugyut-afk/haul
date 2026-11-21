# Slither report

Command: `slither . --filter-paths "lib/forge-std|mocks|test|script" --exclude-informational --exclude-optimization --exclude-low`

Scope: `Haul`, `HaulFactory`, `HaulZapper`, and their libraries/interfaces.

## Results

10 contracts analyzed, 59 detectors, **2 findings** (both accepted):

1. **uninitialized-local** in `HaulFactory._deploy` — `Haul.Init memory i` is declared then filled field-by-field before `new Haul(i)`. Not a bug.
2. **unused-return** in `HaulZapper._pullAndBuy` — `MockDex.buy` reverts on failure; the paid amount is already bounded by `quoteMint` + `maxUsdc`. Not a bug.

No high or medium issues were reported after excluding informational, optimization, and low-severity detectors.

## Stderr excerpt

```
INFO:Detectors:
Detector: uninitialized-local
HaulFactory._deploy(string,string,string,address[],uint256[],uint16,uint16,uint256,uint8).i (src/HaulFactory.sol#221) is a local variable never initialized
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#uninitialized-local-variables
INFO:Detectors:
Detector: unused-return
HaulZapper._pullAndBuy(address,uint256,uint256) (src/HaulZapper.sol#80-90) ignores return value by dex.buy(tokens[i],amounts[i],type()(uint256).max) (src/HaulZapper.sol#87)
Reference: https://github.com/crytic/slither/wiki/Detector-Documentation#unused-return
INFO:Slither:/workspace/haul analyzed (10 contracts with 59 detectors), 2 result(s) found

```
