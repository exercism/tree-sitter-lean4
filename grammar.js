/**
 * @file Tree-sitter grammar for Lean 4, as used by Exercism's representer
 * @author Exercism
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// The grammar covers the Lean that Exercism students write: programs in
// term mode and do-notation, with a shallow parse of tactic proofs and of
// commands that define new syntax. Line breaks matter in Lean, so the
// external scanner (src/scanner.c) tracks indentation and emits _indent,
// _dedent and _newline around blocks.

const PREC = {
  leading: -1,
  apply: 1,
  pipe: 2,
  orelse: 3,
  arrow: 4,
  or: 5,
  and: 6,
  not: 7,
  range: 8,
  compare: 9,
  bind: 10,
  bitxor: 11,
  bitand: 12,
  add: 13,
  cons: 14,
  mul: 15,
  neg: 16,
  pow: 17,
  shift: 17,
  compose: 18,
  map: 19,
  app: 21,
  postfix: 22,
};

// Lean's identifier characters (see isLetterLike and isSubScriptAlnum in
// Lean's Init/Meta.lean). λ, Π and Σ are left out because they are tokens.
const ID_FIRST = 'a-zA-Z_\u03b1-\u03ba\u03bc-\u03c9\u0391-\u039f\u03a1\u03a2\u03a4-\u03a9\u03ca-\u03fb\u1f00-\u1ffe\u2100-\u214f\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u017f';
const ID_REST = ID_FIRST + '0-9\'!?\u2080-\u2089\u2090-\u209c\u1d62-\u1d6a\u2c7c';
const ID_PART = `(?:[${ID_FIRST}][${ID_REST}]*|«[^»\\n]*»)`;
const IDENT = `${ID_PART}(?:\\.(?:${ID_PART}|[0-9]+))*`;

const sep1 = (rule, separator) => seq(rule, repeat(seq(separator, rule)));
const commaSep = (rule) => optional(seq(sep1(rule, ','), optional(',')));
const commaSep1 = (rule) => seq(sep1(rule, ','), optional(','));

module.exports = grammar({
  name: 'lean',

  word: $ => $.identifier,

  externals: $ => [
    $._indent,
    $._dedent,
    $._newline,
    $.block_comment,
    $.syntax_quotation,
    $.tactic,
    $._command_start,
    'then',
    'else',
    'catch',
    'finally',
    $._error_sentinel,
  ],

  extras: $ => [/\s/, $.comment, $.block_comment],

  supertypes: $ => [$._expression, $._statement, $._primary],

  conflicts: $ => [
    [$.termination_by, $._primary],
  ],

  rules: {
    source_file: $ => repeat($._command),

    // Commands

    _command: $ => choice(
      $.import,
      $.open,
      $.namespace,
      $.section,
      $.end,
      $.variable,
      $.universe,
      $.declaration,
      $.hash_command,
      $.set_option,
      $.syntax_command,
      $.declare_syntax_cat,
      $.macro_rules,
      $.macro,
      $.notation,
      $.mixfix,
      $.user_command,
    ),

    import: $ => seq('import', field('module', $.identifier)),

    open: $ => prec.right(seq(
      'open',
      repeat1(field('namespace', $.identifier)),
      optional(seq('(', repeat1($.identifier), ')')),
    )),

    namespace: $ => seq('namespace', field('name', $.identifier)),

    section: $ => prec.right(seq('section', optional(field('name', $.identifier)))),

    end: $ => prec.right(seq('end', optional(field('name', $.identifier)))),

    variable: $ => prec.right(seq('variable', repeat1($._binder))),

    universe: $ => prec.right(seq('universe', repeat1($.identifier))),

    hash_command: $ => seq(field('command', $.hash_keyword), field('argument', $._expression)),

    hash_keyword: _ => /#[a-z_]+/,

    set_option: $ => seq(
      'set_option',
      field('name', $.identifier),
      field('value', choice($.identifier, $.number, $.string)),
    ),

    // A command defined by the solution itself, such as
    // `register_colors [ black := 0 ]`. The scanner emits _command_start
    // before a name at the start of a line, where a command can begin.
    user_command: $ => prec.right(seq($._command_start, field('name', $.identifier), repeat($._argument))),

    declaration: $ => seq(
      repeat(choice($.attributes, $.modifier)),
      choice(
        $.definition,
        $.instance,
        $.structure,
        $.inductive,
      ),
    ),

    attributes: $ => seq('@[', sep1($.attribute, ','), ']'),

    attribute: $ => seq($.identifier, repeat(choice($.identifier, $.number))),

    modifier: _ => choice('private', 'protected', 'partial', 'noncomputable', 'unsafe', 'nonrec'),

    definition: $ => prec.right(seq(
      choice(
        seq(
          field('kind', choice('def', 'theorem', 'lemma', 'abbrev', 'opaque', 'axiom')),
          field('name', $.identifier),
        ),
        field('kind', 'example'),
      ),
      repeat(field('parameter', $._binder)),
      optional(seq(':', field('type', $._expression))),
      optional($._declaration_value),
      repeat($._declaration_suffix),
    )),

    _declaration_value: $ => choice(
      seq(':=', field('body', $._body)),
      field('body', $.match_alternatives),
    ),

    _declaration_suffix: $ => choice(
      $.where_clause,
      $.termination_by,
      $.decreasing_by,
      $.deriving,
    ),

    where_clause: $ => seq(
      'where',
      choice(
        seq($._indent, sep1($.where_declaration, $._newline), optional($._newline), $._dedent),
        $.where_declaration,
      ),
    ),

    where_declaration: $ => prec.right(seq(
      repeat(choice($.attributes, $.modifier)),
      field('name', $.identifier),
      repeat(field('parameter', $._binder)),
      optional(seq(':', field('type', $._expression))),
      $._declaration_value,
    )),

    termination_by: $ => prec.right(seq(
      'termination_by',
      optional('structural'),
      optional(seq(repeat1(choice($.identifier, $.hole)), '=>')),
      field('measure', $._expression),
    )),

    decreasing_by: $ => seq('decreasing_by', field('proof', $._tactic_body)),

    deriving: $ => seq('deriving', sep1(field('class', $.identifier), ',')),

    instance: $ => prec.right(seq(
      'instance',
      optional(seq('(', 'priority', ':=', $._expression, ')')),
      optional(field('name', $.identifier)),
      repeat(field('parameter', $._bracketed_binder)),
      ':',
      field('type', $._expression),
      optional(choice(
        seq(':=', field('body', $._body)),
        $.where_clause,
      )),
    )),

    structure: $ => prec.right(seq(
      field('kind', choice('structure', 'class')),
      field('name', $.identifier),
      repeat(field('parameter', $._binder)),
      optional(seq('extends', sep1($._expression, ','))),
      optional(seq(':', field('type', $._expression))),
      optional(seq('where', optional(choice(
        seq($._indent, sep1($._structure_item, $._newline), optional($._newline), $._dedent),
        $._structure_item,
      )))),
      optional($.deriving),
    )),

    _structure_item: $ => choice($.structure_field, $.constructor_name),

    constructor_name: $ => seq(repeat($.modifier), field('name', $.identifier), '::'),

    structure_field: $ => prec.right(seq(
      repeat($.modifier),
      repeat1(field('name', $.identifier)),
      repeat(field('parameter', $._bracketed_binder)),
      choice(
        seq(':', field('type', $._expression), optional(seq(':=', field('default', $._body)))),
        seq(':=', field('default', $._body)),
      ),
    )),

    inductive: $ => prec.right(seq(
      'inductive',
      field('name', $.identifier),
      repeat(field('parameter', $._binder)),
      optional(seq(':', field('type', $._expression))),
      optional('where'),
      repeat($.constructor),
      optional($.deriving),
    )),

    constructor: $ => prec.right(seq(
      '|',
      repeat($.modifier),
      field('name', $.identifier),
      repeat(field('parameter', $._binder)),
      optional(seq(':', field('type', $._expression))),
    )),

    // Commands that define syntax get only a shallow parse.

    syntax_command: $ => seq(
      'syntax',
      optional(seq(':', $.number)),
      optional($.named_argument),
      repeat1($._syntax_item),
      ':',
      field('category', $.identifier),
    ),

    _syntax_item: $ => choice(
      $.string,
      $.identifier,
      seq('(', repeat1($._syntax_item), ')'),
      ',*', ',+', '*', '+', '?', '<|>',
    ),

    declare_syntax_cat: $ => seq('declare_syntax_cat', field('name', $.identifier)),

    macro_rules: $ => seq('macro_rules', $.match_alternatives),

    macro: $ => seq(
      'macro',
      repeat1(choice($.string, $.identifier, seq('(', repeat1($._syntax_item), ')'))),
      ':',
      field('category', $.identifier),
      '=>',
      field('body', $._body),
    ),

    notation: $ => seq(
      'notation',
      optional(seq(':', $.number)),
      repeat1(choice($.string, $.identifier)),
      '=>',
      field('body', $._expression),
    ),

    mixfix: $ => seq(
      choice('infix', 'infixl', 'infixr', 'prefix', 'postfix'),
      ':',
      $.number,
      $.string,
      '=>',
      field('body', $._expression),
    ),

    // Binders

    _binder: $ => choice($._bracketed_binder, $.identifier, $.hole),

    _bracketed_binder: $ => choice(
      $.explicit_binder,
      $.implicit_binder,
      $.instance_binder,
      $.strict_implicit_binder,
    ),

    explicit_binder: $ => seq(
      '(',
      repeat1(field('name', choice($.identifier, $.hole))),
      optional(seq(':', field('type', $._expression))),
      optional(seq(':=', field('default', $._expression))),
      ')',
    ),

    implicit_binder: $ => seq(
      '{',
      repeat1(field('name', choice($.identifier, $.hole))),
      optional(seq(':', field('type', $._expression))),
      '}',
    ),

    strict_implicit_binder: $ => seq(
      choice('⦃', '{{'),
      repeat1(field('name', choice($.identifier, $.hole))),
      optional(seq(':', field('type', $._expression))),
      choice('⦄', '}}'),
    ),

    instance_binder: $ => seq(
      '[',
      optional(seq(field('name', $.identifier), ':')),
      field('type', $._expression),
      ']',
    ),

    // Blocks and statements

    _body: $ => choice($.block, $._inline_statement),

    _inline_statement: $ => choice(
      $.assignment,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $._expression,
    ),

    block: $ => seq(
      $._indent,
      sep1($._statement, choice($._newline, ';')),
      optional(choice($._newline, ';')),
      $._dedent,
    ),

    _statement: $ => choice(
      $.let_statement,
      $.have_statement,
      $.assignment,
      $.for_statement,
      $.while_statement,
      $.repeat_statement,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $.try_statement,
      $._expression,
    ),

    let_statement: $ => prec.right(seq(
      'let',
      optional(choice('mut', 'rec')),
      field('pattern', choice($._primary, $.application)),
      optional(seq(':', field('type', $._expression))),
      choice(
        seq(
          choice(':=', '←', '<-'),
          field('value', $._body),
          optional(seq('|', field('alternative', $._body))),
        ),
        field('value', $.match_alternatives),
      ),
    )),

    have_statement: $ => prec.right(seq(
      'have',
      optional(field('name', choice($.identifier, $.hole))),
      optional(seq(':', field('type', $._expression))),
      optional(seq(':=', field('value', $._body))),
    )),

    assignment: $ => prec.right(1, seq(
      field('left', $.identifier),
      field('operator', choice(':=', '←', '<-', '+=', '-=', '*=', '/=', '++=')),
      field('right', $._body),
    )),

    for_statement: $ => prec.right(PREC.app + 5, seq(
      'for',
      optional(seq(field('proof', $.identifier), ':')),
      field('pattern', $._expression),
      'in',
      field('iterable', $._loop_expression),
      'do',
      field('body', $._body),
    )),

    while_statement: $ => prec.right(PREC.app + 5, seq(
      'while',
      optional(seq(field('proof', $.identifier), ':')),
      field('condition', $._loop_expression),
      'do',
      field('body', $._body),
    )),

    // The expression before a loop's `do` can't end in a `do` block, as in
    // Lean, so it gets its own small set of forms.
    _loop_expression: $ => choice(
      $._primary,
      alias($.loop_application, $.application),
      alias($.loop_binary_expression, $.binary_expression),
      alias($.loop_unary_expression, $.unary_expression),
    ),

    loop_application: $ => prec.right(PREC.app, seq(
      field('function', $._primary),
      repeat1(field('argument', $._argument)),
    )),

    loop_binary_expression: $ => prec.left(seq(
      field('left', $._loop_expression),
      field('operator', choice(
        '||', '∨', '&&', '∧', '=', '==', '!=', '≠', '<', '>', '<=', '>=', '≤', '≥',
        '+', '-', '*', '/', '%', '++', '::', '...', '...=', '|>', '<|', '$', '∈',
      )),
      field('right', $._loop_expression),
    )),

    loop_unary_expression: $ => prec(PREC.not, seq(
      field('operator', choice('!', '¬')),
      field('argument', $._loop_expression),
    )),

    repeat_statement: $ => seq('repeat', field('body', $._body)),

    return_statement: $ => prec.right(seq('return', optional(field('value', $._expression)))),

    break_statement: _ => 'break',

    continue_statement: _ => 'continue',

    try_statement: $ => prec.right(seq(
      'try',
      field('body', $._body),
      repeat($.catch_clause),
      optional($.finally_clause),
    )),

    catch_clause: $ => seq(
      'catch',
      field('pattern', $._primary),
      optional(seq(':', field('type', $._expression))),
      '=>',
      field('body', $._body),
    ),

    finally_clause: $ => seq('finally', field('body', $._body)),

    // Expressions

    _expression: $ => choice(
      $._primary,
      $.application,
      $.binary_expression,
      $.unary_expression,
      $.fun,
      $.if_expression,
      $.match_expression,
      $.do_expression,
      $.by_tactic,
      $.show_expression,
      $.quantifier,
    ),

    application: $ => prec.right(PREC.app, seq(
      field('function', $._primary),
      choice(
        seq(
          repeat1(field('argument', $._argument)),
          optional(field('argument', $._trailing_argument)),
        ),
        field('argument', $._trailing_argument),
      ),
    )),

    _argument: $ => choice(
      $._primary,
      $.named_argument,
      alias($.not_argument, $.unary_expression),
    ),

    // `!b` binds tightly enough to be an argument, as in `guard !xs.isEmpty`.
    not_argument: $ => seq(field('operator', '!'), field('argument', $._primary)),

    // `fun` and `do` can only be the last argument, because their bodies
    // run to the end of the expression.
    _trailing_argument: $ => choice($.fun, $.do_expression),

    named_argument: $ => seq('(', field('name', $.identifier), ':=', field('value', $._expression), ')'),

    binary_expression: $ => {
      const table = [
        [prec.right, PREC.apply, choice('<|', '$')],
        [prec.left, PREC.pipe, choice('|>', '|>.')],
        [prec.right, PREC.orelse, choice('<|>', '↔')],
        [prec.right, PREC.arrow, choice('→', '->')],
        [prec.right, PREC.or, choice('||', '∨')],
        [prec.right, PREC.and, choice('&&', '∧', '×')],
        [prec.left, PREC.range, choice('...', '...=', '<...', '<...=')],
        [prec.left, PREC.compare, choice('=', '==', '!=', '≠', '<', '>', '<=', '>=', '≤', '≥', '∈', '∉', '∣', '⊆', '⊂', '▸')],
        [prec.left, PREC.bind, choice('>>=', '|||', '>>')],
        [prec.left, PREC.bitxor, '^^^'],
        [prec.left, PREC.bitand, choice('&&&', '<*>', '*>', '<*')],
        [prec.left, PREC.add, choice('+', '-', '++', '∪', '\\')],
        [prec.right, PREC.cons, '::'],
        [prec.left, PREC.mul, choice('*', '/', '%', '∩')],
        [prec.left, PREC.shift, choice('<<<', '>>>')],
        [prec.right, PREC.pow, '^'],
        [prec.right, PREC.compose, '∘'],
        [prec.right, PREC.map, '<$>'],
      ];
      return choice(...table.map(([fn, p, op]) => fn(p, seq(
        field('left', $._expression),
        field('operator', op),
        field('right', $._expression),
      ))));
    },

    unary_expression: $ => choice(
      prec(PREC.neg, seq(field('operator', '-'), field('argument', $._expression))),
      prec(PREC.not, seq(field('operator', choice('!', '¬')), field('argument', $._expression))),
      prec(PREC.neg, seq(field('operator', '~~~'), field('argument', $._expression))),
      prec.right(PREC.leading, seq(field('operator', choice('←', '<-')), field('argument', $._expression))),
    ),

    fun: $ => prec.right(PREC.leading, seq(
      choice('fun', 'λ'),
      choice(
        seq(
          repeat1(field('parameter', $._primary)),
          optional(seq(':', field('type', $._primary))),
          choice('=>', '↦'),
          field('body', $._body),
        ),
        field('alternatives', $.match_alternatives),
      ),
    )),

    if_expression: $ => prec.right(PREC.leading, seq(
      'if',
      choice(
        seq(
          optional(seq(field('proof', $.identifier), ':')),
          field('condition', $._expression),
        ),
        seq('let', field('pattern', $._expression), ':=', field('value', $._expression)),
      ),
      'then',
      field('consequence', $._body),
      optional(seq('else', field('alternative', $._body))),
    )),

    match_expression: $ => prec.right(PREC.leading, seq(
      'match',
      sep1($.match_discriminant, ','),
      'with',
      field('alternatives', $.match_alternatives),
    )),

    match_discriminant: $ => seq(
      optional(seq(field('proof', $.identifier), ':')),
      field('value', $._expression),
    ),

    match_alternatives: $ => prec.right(repeat1($.match_alternative)),

    match_alternative: $ => prec.right(seq(
      '|',
      sep1(field('pattern', $._expression), ','),
      repeat(seq('|', sep1(field('pattern', $._expression), ','))),
      '=>',
      field('body', $._body),
    )),

    do_expression: $ => prec.right(PREC.leading, seq('do', field('body', $._body))),

    show_expression: $ => prec.right(PREC.leading, seq(
      'show',
      field('type', $._expression),
      optional(choice(
        seq('from', field('value', $._expression)),
        field('value', $.by_tactic),
      )),
    )),

    quantifier: $ => prec.right(PREC.leading, seq(
      choice('∀', '∃', 'forall', 'exists'),
      repeat1($._primary),
      ',',
      field('body', $._expression),
    )),

    // Tactic proofs get a shallow parse: the scanner lexes each tactic as one
    // token.

    by_tactic: $ => prec.right(PREC.leading, seq('by', field('proof', $._tactic_body))),

    _tactic_body: $ => choice($.tactic_block, $.tactic),

    tactic_block: $ => seq(
      $._indent,
      sep1($.tactic, choice($._newline, ';')),
      optional(choice($._newline, ';')),
      $._dedent,
    ),

    // Atoms and other tightly bound terms

    _primary: $ => choice(
      $.identifier,
      $.dot_identifier,
      $.cdot,
      $.hole,
      $.synthetic_hole,
      $.number,
      $.string,
      $.char,
      $.interpolated_string,
      $.name_literal,
      $.syntax_quotation,
      $.parenthesized_expression,
      $.tuple,
      $.unit,
      $.type_ascription,
      $.list,
      $.array,
      $.range,
      $.anonymous_constructor,
      $.structure_instance,
      $.subtype,
      $.projection,
      $.index_expression,
      $.explicit,
      $.coercion,
      $.named_pattern,
      $.empty_set,
    ),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    tuple: $ => seq('(', $._expression, repeat1(seq(',', $._expression)), ')'),

    unit: _ => seq('(', ')'),

    type_ascription: $ => seq('(', field('value', $._expression), ':', optional(field('type', $._expression)), ')'),

    // A list element can be an assignment because commands defined by the
    // solution, such as `register_colors [ black := 0 ]`, take them.
    list: $ => seq('[', commaSep(choice($._expression, $.field_assignment)), ']'),

    array: $ => seq('#[', commaSep($._expression), ']'),

    range: $ => seq(
      '[',
      optional(field('start', $._expression)),
      ':',
      field('end', $._expression),
      optional(seq(':', field('step', $._expression))),
      ']',
    ),

    anonymous_constructor: $ => seq('⟨', commaSep($._expression), '⟩'),

    structure_instance: $ => seq(
      '{',
      optional(seq(field('base', $._primary), 'with')),
      commaSep(choice($.field_assignment, field('field', $.identifier), '..')),
      '}',
    ),

    field_assignment: $ => seq(
      field('name', $.identifier),
      ':=',
      field('value', $._expression),
      optional(seq(':', field('type', $._expression))),
    ),

    subtype: $ => seq(
      '{',
      field('name', $.identifier),
      optional(seq(':', field('type', $._expression))),
      '//',
      field('predicate', $._expression),
      '}',
    ),

    projection: $ => prec.left(PREC.postfix, seq(
      field('value', $._primary),
      field('field', alias($._projection_field, $.field)),
    )),

    _projection_field: _ => token.immediate(prec(2, new RegExp(`\\.(?:${ID_PART}|[0-9]+)(?:\\.(?:${ID_PART}|[0-9]+))*`))),

    index_expression: $ => prec.left(PREC.postfix, seq(
      field('value', $._primary),
      token.immediate(prec(2, '[')),
      field('index', $._expression),
      ']',
      optional(choice(
        token.immediate('!'),
        token.immediate('?'),
        seq(token.immediate('\''), field('proof', $.identifier)),
      )),
    )),

    explicit: $ => seq('@', $.identifier),

    coercion: $ => seq('↑', $._primary),

    named_pattern: $ => prec(PREC.app, seq(
      field('name', $.identifier),
      token.immediate(prec(2, '@')),
      field('pattern', $._primary),
    )),

    empty_set: _ => '∅',

    cdot: _ => choice('·', '.'),

    hole: _ => '_',

    synthetic_hole: _ => token(seq('?', choice('_', new RegExp(ID_PART)))),

    dot_identifier: _ => token(seq('.', new RegExp(IDENT))),

    identifier: _ => new RegExp(IDENT),

    number: _ => token(choice(
      /0[xX][0-9a-fA-F_]+/,
      /0[bB][01_]+/,
      /0[oO][0-7_]+/,
      /[0-9][0-9_]*(\.[0-9][0-9_]*)?([eE][+-]?[0-9]+)?/,
    )),

    string: _ => /"([^"\\]|\\(.|\n))*"/,

    char: _ => /'([^'\\\n]|\\.|\\x[0-9a-fA-F]{2}|\\u[0-9a-fA-F]{4})'/,

    name_literal: _ => token(seq('`', new RegExp(IDENT))),

    interpolated_string: $ => seq(
      choice('s!"', 'f!"', 'm!"'),
      repeat(choice($.string_content, $.escape_sequence, $.interpolation)),
      token.immediate('"'),
    ),

    string_content: _ => token.immediate(prec(1, /[^"\\{]+/)),

    escape_sequence: _ => token.immediate(prec(1, /\\(.|\n)/)),

    interpolation: $ => seq(token.immediate('{'), $._expression, '}'),

    comment: _ => token(seq('--', /.*/)),
  },
});
