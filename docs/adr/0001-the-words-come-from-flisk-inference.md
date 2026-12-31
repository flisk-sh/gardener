# 0001. The words of a tower come from Flisk Inference

- Date: 2026-12-31
- Status: Accepted (the owner, 2026-12-31: "Everything should be through inference.")

## In short

```
before:  gardener -> Workers AI (its own AI binding)
after:   gardener -> flisk-inference (bound) -> a model
```

## Decision

No direct model call. Without `WOLF_KEY`, Gardener calls `POST /v1/guest/messages` of Flisk Inference through the `INFERENCE` service binding, with no key. So nothing has to be set up by hand. The `[ai]` binding is gone.

## Consequences

- The calls come out of the keyless allowance of Inference (40 a day for one caller, shared by all for 400), which Flisk Control and Flisk Browser use too. Gardener asks at most 6 times a day.
- The keyless answer is at most 700 tokens. Two towers tried on 2026-12-31 used about 380.
- The model is the one Inference picks for keyless calls, not Qwen2.5-Coder.
