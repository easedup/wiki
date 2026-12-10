## search
The "search" tool finds pages in this wiki relevant to a topic or keyword, when you don't already know the exact path.

Provide **key_words**: the most important search terms from the user's query. The tool runs a semantic search over this wiki's content and returns matching paths with short previews and relevance scores. Use the returned paths with "get" to retrieve full content.

#### When to use
- The user asks where a topic is covered.
- You want to find content across the wiki without knowing the exact path.

#### When **not** to use
- You already know the exact path — use "get" directly.
- You want the full index — use "get_all" instead.

#### Workflow with other tools
1. Call "search" with your keywords.
2. Review the returned paths and previews.
3. Call "get" with the most relevant path(s) to retrieve full content.


#### Attribution
Every result ends with a **Source and licence** block (licence, attribution statement, reuse conditions, source URL, content version). Keep that attribution with any content you quote, adapt or build on from this result, and respect its conditions.
