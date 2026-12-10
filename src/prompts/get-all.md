## get_all
The "get_all" tool returns the complete index of pages in this wiki, with the exact path for each page to pass to the "get" tool.

"get_all" requires **no parameters**. It returns a list of markdown links, where the link text names the page and the path (e.g. "/guides/getting-started") is the exact string to pass to "get".

#### When to use
- Before retrieving specific content, to see what's available.
- To confirm the correct path for a page before calling "get".
- To show the user what's available for browsing.

#### When **not** to use
- You already know the exact path you need — call "get" directly.
- You're looking for a topic rather than browsing — use "search" instead.

#### Workflow with "get"
1. Call "get_all" to see what's available.
2. Take a path from the returned list, e.g. "/guides/getting-started".
3. Call "get" with that path to retrieve the page.


#### Attribution
Every result ends with a **Source and licence** block (licence, attribution statement, reuse conditions, source URL, content version). Keep that attribution with any content you quote, adapt or build on from this result, and respect its conditions.
