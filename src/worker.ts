// The Worker this repository deploys. Projects that depend on this package
// write their own entry point the same way (see index.ts).
import { createWiki } from "./index";

export default createWiki<Env>();
