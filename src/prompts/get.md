## get
The "get" tool retrieves the full markdown content of one page in this wiki.

Provide the **path** exactly as returned by "get_all", including the leading slash (e.g. "/guides/getting-started"). Don't construct paths by hand; if you're not sure of the exact path, call "get_all" first.

#### When to use
- The user needs the content of a specific page, and you know (or have just looked up with "get_all") its exact path.

#### When **not** to use
- You don't know the exact path — call "get_all" first, or "search" if you only have a topic or keyword.

#### Usage example
`{ path: "/guides/getting-started" }`


#### Attribution
Every result ends with a **Source and licence** block (licence, attribution statement, reuse conditions, source URL, content version). Keep that attribution with any content you quote, adapt or build on from this result, and respect its conditions.
