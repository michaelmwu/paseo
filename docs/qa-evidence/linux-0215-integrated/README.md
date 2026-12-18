# Personal Linux v0.21.5 integration, 2026-12-18

The base is #89 at 68925bab0. Its history includes host activity (63947b488), Projects, search, menus and schedule reuse (7dab80f02), recovery and remote browsing (33640077c), detached fork selection (aabd99ebf), and schedule guards through db1c821a1.

This build integrates the remaining #84 server changes through 2131c11b1, #87 at a27db68df for project-scoped creation drafts, and #91 at ec3a76675 for definitely unsent launches. The footer proposal remains separate.

The browser tests used an isolated daemon with synthetic projects. After a failed launch, the second project opened a fresh composer and created one workspace with one agent. Returning to the original project restored its draft. The schedule editor retained the selected existing workspace and agent.

![Second project after creation](1218-created.jpg)
![First project with preserved draft](1218-restored.jpg)
![Saved schedule selection](1218-picker.png)

907 focused tests passed across the app, client, protocol and server. Three Chromium tests passed. The Linux x64 AppImage smoke test exercised the renderer, daemon, bundled CLI, plugins and terminal. These local checks do not establish hosted CI status.
