# tree-sitter-lean4

This is a [tree-sitter](https://tree-sitter.github.io/) grammar for [Lean 4](https://lean-lang.org/).
Exercism's representer uses it to parse students' Lean solutions.
The grammar's name is `lean`.

## What it covers

The grammar covers the Lean that students write on Exercism's Lean track, which teaches Lean 4.29.
It parses ordinary programs in term mode and in do-notation:

- `import`, `open`, `namespace`, `section`, `end`, `variable`, `#eval` and the other `#` commands
- `def`, `theorem`, `abbrev`, `instance`, `structure`, `class` and `inductive`, with attributes, modifiers, binders, `where` clauses, `deriving`, `termination_by` and `decreasing_by`
- definitions by pattern matching, and `match` with several discriminants, `match h : e with` and arms that share a body (`| .a | .b => ...`)
- `let`, `let mut`, `let rec`, `have`, `show ... from`, `fun` and `λ` (also with match arms)
- `if`/`then` with or without `else`, `if let`, `for ... in ... do`, `while`, `repeat`, `return`, `break`, `continue`, `try`/`catch`/`finally`, `:=` and `←` assignments, and `let ... | fallback`
- operators, pipelines (`|>`, `|>.`, `<|`, `$`), `·` functions, projections, indexing (`xs[i]!`), named arguments, ranges (`[a:b]`, `a...=b`), anonymous constructors, structure instances and subtypes
- numbers, strings, characters, interpolated strings (`s!"..."`), comments and doc comments

Line breaks and columns end statements in Lean, so an external scanner in `src/scanner.c` tracks indentation.

Two parts of Lean get only a shallow parse, with little structure:

- Tactic proofs (`by ...`). The scanner reads each tactic as one `tactic` token, with any lines that continue it.
- Commands that define syntax: `syntax`, `declare_syntax_cat`, `macro_rules`, `macro`, `notation` and commands defined by the solution itself. Syntax quotations (`` `(...) ``) are single tokens.

## What it does not parse yet

- Structure instances that put each field on its own line without commas.
- Several statements on one line separated by `;` outside a tactic proof.
- `mutual` blocks and other commands used mainly to write Lean itself.

## Building and testing

You need Node.js and a C compiler.

```sh
npx tree-sitter-cli@0.25.10 generate
npx tree-sitter-cli@0.25.10 test
npx tree-sitter-cli@0.25.10 parse path/to/file.lean
```

The generated parser in `src/` is committed. After changing `grammar.js`, run `generate` and commit `src/` with it. CI fails if `src/` doesn't match the grammar.

The corpus tests in `test/corpus/` use code from the example solutions in [exercism/lean](https://github.com/exercism/lean) and hand-written snippets.

## Licence

MIT. See [LICENSE](LICENSE).
