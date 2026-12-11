# Calculator

Adds a **Calculator** entry to the left sidebar. The entry opens a global page in the centre column, so it stays available across Sessions and works with no conversation selected.

## Install

This is a local DSH bundle built against DSH 0.2.2-rc.5. Clone the repository, then in DSH open **Plugins → Add plugin** and choose the cloned directory; the **Calculator** entry appears in the left sidebar once the bundle is enabled.

## Use

1. Open **Calculator** from the left sidebar (the calculator icon beside Plugins and Schedules).
2. Type an expression in the field or use the on-screen keypad. Supported operators are `+`, `-`, `*`, `/`, `%` (remainder), and `^` (power, right-associative), with parentheses and decimals. `× ÷ −` and full-width digits and brackets from an IME are accepted. The keypad's **AC** clears the expression and the **backspace key** deletes the last character.
3. The result appears as you type. Press **Enter**, the keypad's **=**, or **Record** to keep it in the history; click a history row to reuse its expression, or **Clear history** to empty the list.
4. **Copy result** puts the displayed value on the clipboard. Click any Session row in the left sidebar to return to the conversation.

## Keypad

```
AC   (    )    ⌫    %
7    8    9    ÷    ^
4    5    6    ×    =
1    2    3    −    =
0    0    .    +    =
```

`0` is double width and `=` spans the last three rows. Digits use the regular label colour, operators the app accent, and function keys a subdued fill; every key has hover, pressed and focus-visible states. A pointer press returns focus to the expression field, while keyboard or assistive-technology activation leaves focus on the key so Tab + Enter keeps working.

## Limitations

- History is kept in memory by the plugin: it survives switching between panels, but it is not saved with Sessions and clears when DSH restarts.
- The expression is parsed by a small recursive descent parser, not evaluated as JavaScript; functions such as `sqrt` or `sin` are not supported, and `%` is a binary remainder rather than a percent sign.
- The panel has no Session binding: it never reads or writes conversation content.

## Development

`node tests/calculator.test.mjs` checks the parser and formatter, the keypad grid wiring, all three dictionaries, the slot registrations and the plugin-scoped history without a browser.

## Files

| File | Purpose |
|:--|:--|
| `package.json` | Bundle manifest: patch row, Client artifact, locale and icon exports. |
| `cordis.patch.yml` | Inserts the `calculator` Host row. |
| `index.js` | Host half; the Client module owns all behaviour. |
| `client.js` | Browser artifact: sidebar entry, main-area page, evaluator, keypad, plugin-scoped history. |
| `locale/*.json` | Plugin Manager title and description in English, Simplified Chinese and Traditional Chinese. |
| `icon.svg` | Plugin Manager icon. |
| `tests/calculator.test.mjs` | Headless checks; not part of the installed bundle. |
