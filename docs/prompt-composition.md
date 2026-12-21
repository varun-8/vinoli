# Topic-based readings

The three steps select topics, show automatically selected and optional evidence, and preview the exact prompt. A combined preview preserves every selected topic and requested applicable evidence. It puts repeated evidence in one shared section, referenced only by the topics that use it. Users can also copy each topic separately for an AI provider with a smaller context limit.

The same preview can be prepared inside AI chat. The handoff is kept briefly in memory, not in route parameters or persistent storage, and must match the current chart. A separate confirmation sends the evidence to the user's configured provider. Profile names and birthplace labels are omitted from the evidence prompt.

Career includes employment versus business, public/private work, suitable fields, progression, working style and next steps. Wellbeing is a symbolic non-medical reflection and does not send health timing or diagnostic material. Missing birth time always disables time-dependent techniques. Broad timing shown by the in-app formatter must match supplied years with overlapping computed period and transit data. A valid year still does not validate a claimed event or make an astrological prediction factual.

Run from the repo after installing the mobile dependencies: `node scripts/verify-prompt-composition.mjs`. The tests use synthetic chart inputs and canned provider responses, not real user data or an external AI call.
