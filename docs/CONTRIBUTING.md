# Contributing to Paired

Thank you for your interest in contributing! This guide will help you get set up and explain our workflow.

---

## Code of conduct

Be kind, inclusive, and respectful. We follow the [Contributor Covenant](https://www.contributor-covenant.org/).

---

## Getting started

1. **Fork** the repository on GitHub
2. **Clone** your fork: `git clone https://github.com/YOUR_USERNAME/Paired`
3. Follow the [SETUP.md](SETUP.md) guide to get the app running locally
4. Create a feature branch: `git checkout -b feat/my-feature`

---

## Branch naming

| Type | Pattern | Example |
|---|---|---|
| Feature | `feat/<description>` | `feat/emergency-button` |
| Bug fix | `fix/<description>` | `fix/login-crash-android` |
| Docs | `docs/<description>` | `docs/api-reference` |
| Refactor | `refactor/<description>` | `refactor/ride-store` |
| Chore | `chore/<description>` | `chore/update-deps` |

---

## Commit messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add emergency contact button on passenger profile
fix: prevent duplicate ride requests on double-tap
docs: update background task limitations for iOS
chore: upgrade axios to 1.13.5
```

---

## Pull request checklist

Before opening a PR, please ensure:

- [ ] Code compiles without errors (`npx tsc --noEmit`)
- [ ] No lint errors (`npx expo lint`)
- [ ] New features have been manually tested on a device or simulator
- [ ] Existing functionality has not been broken
- [ ] Accessibility labels are added to new interactive elements
- [ ] Relevant documentation is updated
- [ ] Commit messages follow Conventional Commits

---

## Code style

- **TypeScript**: strict mode, no `any` unless unavoidable (use a comment to explain why)
- **Components**: functional components with hooks; no class components
- **Styles**: always use `StyleSheet.create()`; no inline style objects
- **State**: use Zustand stores for global state; `useState` for local UI state
- **Error handling**: always handle errors in async functions; never swallow errors silently
- **Imports**: absolute imports using `../../` paths (no barrel files for now)

---

## Project areas

| Area | Files | Maintainer |
|---|---|---|
| Authentication | `app/(auth)/`, `store/authStore.ts` | Core team |
| Passenger flow | `app/(passenger)/` | Core team |
| Driver flow | `app/(driver)/` | Core team |
| Background tasks | `services/location.ts`, `services/backgroundFetch.ts` | Core team |
| API client | `services/api.ts` | Core team |
| Types | `types/index.ts` | Core team |
| Documentation | `docs/` | All contributors welcome |

---

## Reporting bugs

Open a GitHub Issue with:

1. A clear title
2. Steps to reproduce
3. Expected behaviour
4. Actual behaviour
5. Device / OS / Expo SDK version
6. Screenshots or logs if available

---

## Feature requests

Open a GitHub Issue with the `enhancement` label and describe:

1. What you want to be able to do
2. Why it would be valuable for passengers or drivers
3. Any implementation ideas (optional)

---

## Questions

Open a GitHub Discussion or join the project Discord (link TBD).

---

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
