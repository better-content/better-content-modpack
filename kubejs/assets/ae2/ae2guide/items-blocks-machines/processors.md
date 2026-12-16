---
navigation:
  parent: items-blocks-machines/items-blocks-machines-index.md
  title: Processors
  icon: logic_processor
  position: 010
categories:
- misc ingredients blocks
item_ids:
- ae2:logic_processor
- ae2:calculation_processor
- ae2:engineering_processor
- ae2:printed_silicon
- ae2:printed_logic_processor
- ae2:printed_calculation_processor
- ae2:printed_engineering_processor
- ae2:silicon
---

# Processors

Print silicon in the <ItemLink id="inscriber" /> with a <ItemLink id="silicon_press" />. The final machine depends on the processor.

## Calculation

<RecipeFor id="printed_calculation_processor" />

Combine the printed Calculation Circuit, redstone and printed silicon in the Inscriber.

<RecipeFor id="calculation_processor" />

## Logic and Engineering

Use a PneumaticCraft Pressure Chamber. For each processor, load one printed silicon, one redstone dust, one Create Electron Tube and one PowerGrid Integrated Circuit.

* Logic: add one gold ingot and reach 3 bar.
* Engineering: add one diamond and reach 4 bar.

Do not print the gold or diamond first. See [Processor Automation](../example-setups/processor-automation.md) for the processing patterns.
