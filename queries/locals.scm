[
  (definition)
  (where_declaration)
  (fun)
  (match_alternative)
  (block)
  (for_statement)
] @local.scope

(explicit_binder name: (identifier) @local.definition)
(implicit_binder name: (identifier) @local.definition)
(instance_binder name: (identifier) @local.definition)
(definition parameter: (identifier) @local.definition)
(where_declaration parameter: (identifier) @local.definition)
(fun parameter: (identifier) @local.definition)
(let_statement pattern: (identifier) @local.definition)
(for_statement pattern: (identifier) @local.definition)
(assignment left: (identifier) @local.reference)

(identifier) @local.reference
