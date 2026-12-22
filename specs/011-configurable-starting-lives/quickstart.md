# Quickstart: validate the starting lives

## Automated

```bash
pnpm build && pnpm test && pnpm typecheck && pnpm lint && pnpm format:check
```

Expect: contract, match, persistence, store, and LEVA rules tests green; the
contract-rev5 and LEVA browser tests green; `tests/shell-boundary.test.ts`
green; island JS still ≤ 90 KiB gzip; `git diff --stat origin/develop --
src/games/meche-meche` empty.

## By hand (`pnpm dev --host`, 360×640, light and dark)

1. New LEVA match: the "Vidas iniciais" card shows 5 between − and +. With 10
   players, no sideways scroll at 360 px (SC-005).
2. Tap − twice: 3. Tap + four times: 7. Go down to 1: − is disabled. Go up to
   10: + is disabled. With the keyboard, at each limit focus stays on the
   button (it does not jump to the page).
3. Set 3, add Ana and Bia, reload: still 3. Start: "Vidas iniciais: 3" shows
   below the round title; round 1 shows "3 vidas" for both. Ana guesses 1,
   takes 0: "2 vidas".
4. No way to change the lives in progress. Reload: still from 3. Fix round 1
   (Ana takes 1): back to 3.
5. Finish. "Revanche" shows Ana and Bia and the counter at 3. Abandon it;
   "Nova partida" for LEVA shows 5.
6. MECHE-MECHE setup: no counter; during its match, no settings line.
7. Old save: in DevTools, store a LEVA match without `settings` under
   `facillit-games:state`; reload: it continues with 5 lives, no notice.
8. Damaged save: set `"settings": { "startingLives": 0 }`; reload: the
   "damaged data" notice, the match is gone.
9. Screen reader (VoiceOver): the buttons read "Diminuir vidas iniciais" /
   "Aumentar vidas iniciais"; the new value is announced with its label
   ("Vidas iniciais: 4").
