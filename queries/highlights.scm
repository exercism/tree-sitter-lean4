[
  (comment)
  (block_comment)
] @comment

[
  "import" "open" "namespace" "section" "end" "variable" "universe"
  "def" "theorem" "lemma" "abbrev" "example" "opaque" "axiom"
  "instance" "structure" "class" "inductive" "extends" "where" "deriving"
  "termination_by" "decreasing_by" "structural"
  "syntax" "declare_syntax_cat" "macro_rules" "macro" "notation"
  "infix" "infixl" "infixr" "prefix" "postfix" "set_option"
  "fun" "λ" "let" "mut" "rec" "have" "show" "from" "by" "do"
  "for" "in" "while" "repeat" "return" "try"
  "match" "with" "if" "then" "else" "catch" "finally"
  "forall" "exists" "∀" "∃"
] @keyword

(break_statement) @keyword
(continue_statement) @keyword
(modifier) @keyword
(hash_keyword) @keyword

(definition name: (identifier) @function)
(where_declaration name: (identifier) @function)
(application function: (identifier) @function.call)
(structure name: (identifier) @type)
(inductive name: (identifier) @type)
(constructor name: (identifier) @constructor)
(constructor_name name: (identifier) @constructor)
(structure_field name: (identifier) @property)
(field_assignment name: (identifier) @property)
(projection field: (field) @property)
(dot_identifier) @constructor

(explicit_binder name: (identifier) @variable.parameter)
(implicit_binder name: (identifier) @variable.parameter)
(instance_binder name: (identifier) @variable.parameter)

(attributes) @attribute

(number) @number
[
  (string)
  (interpolated_string)
] @string
(char) @character
(escape_sequence) @string.escape
(name_literal) @string.special.symbol
(syntax_quotation) @string.special

(interpolation
  "{" @punctuation.special
  "}" @punctuation.special)

(tactic) @embedded

[
  (hole)
  (synthetic_hole)
  (cdot)
] @variable.builtin

(binary_expression operator: _ @operator)
(unary_expression operator: _ @operator)
[":=" "←" "<-" "=>" "↦" "|" "::"] @operator

["(" ")" "[" "]" "{" "}" "⟨" "⟩" "#[" "@["] @punctuation.bracket
["," ":" ";"] @punctuation.delimiter

(identifier) @variable
