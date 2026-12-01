# Project Architecture Rules

- New visitors default to the `d3` design with the `d3-cyan-dark` palette; saved visitor appearance choices remain authoritative so customization persists.
- Keep post-chat response-length normalization and prompt guidance in a separately tested helper so UI choices consistently govern streamed responses and summaries.
