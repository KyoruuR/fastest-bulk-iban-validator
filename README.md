# fastest-bulk-iban-validator

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/KyoruuR/fastest-bulk-iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/KyoruuR/fastest-bulk-iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

A bulk IBAN checksum validator in Node.js: one pass over the input bytes,
answering `CC VALID` / `CC INVALID` (or `XX INVALID`) per line. Spaces are
stripped and case is folded through a byte table; the first four characters
are held back and applied at end of line instead of building a rearranged
string. Appending a letter of value `v` is `r = r*100 + v`, and since
`100 mod 97 = 3` that is `r = r*3 + v` modulo 97, so the remainder only
needs reducing when it grows past 8e14 (still exact below 2^53). Lines that
are certainly invalid are answered immediately and skipped with the native
`Buffer.indexOf` memchr. No BigInt, no regex, no per-line allocation.

## Run it

```sh
node main.ts
```

Reads the single `/input/<id>.in` file (or `$MAKEFUN_INPUT_DIR`) and writes
`/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`), one answer line per input
line. Node.js 22+, standard library only.

---

<sub>Entered on [make.fun](https://make.fun/?ref=v0h9d5k6&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
