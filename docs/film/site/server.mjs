import http from "http"; import fs from "fs";
http.createServer((q, r) => { const f = q.url === "/bfs" ? "/tmp/film/site/bfs.html" : null; if (!f) { r.writeHead(404); return r.end("nf"); } r.writeHead(200, { "content-type": "text/html" }); r.end(fs.readFileSync(f)); }).listen(8099, () => console.log("site on 8099"));
