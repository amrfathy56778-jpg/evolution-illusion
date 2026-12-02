# Project Architecture Rules

- New visitors default to the `d3` design with the `d3-cyan-dark` palette; saved visitor appearance choices remain authoritative so customization persists.
- Keep post-chat response-length normalization in its tested helper; mirror its guidance inline only when an isolated Edge Function cannot bundle that helper.
